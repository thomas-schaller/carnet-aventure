package aventure.solo.controller;

import aventure.solo.application.*;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.TailleCommunaute;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class CommunauteControllerTest {
    @Test
    void createsAndWeightsACommunityWithoutModifyingOtherGroups() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var pnj = new Personnage("Arthur", "Roi"); pnj.setId(UUID.randomUUID());
        aventure.ajouterGroupe(pnj);
        var mvc = MockMvcBuilders.standaloneSetup(new CommunauteController(new AjoutCommunauteUseCase(repository), new ModifierCommunauteUseCase(repository)),
                new PonderationController(new ModifierPonderationUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/communaute";
        assertEquals(200, mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nom\":\"  Camelot  \",\"taille\":\"VILLE\",\"description\":\"Une cité fortifiée\"}"))
                .andReturn().getResponse().getStatus());
        var communaute = aventure.getCommunautes().getFirst();
        assertEquals("Camelot", communaute.getNom());
        assertEquals(TailleCommunaute.VILLE, communaute.getTaille());
        assertEquals("Une cité fortifiée", communaute.getDescription());
        assertEquals(1, communaute.getPonderation());
        communaute.setId(UUID.randomUUID());
        String poids = url + "/" + communaute.getId() + "/ponderation";
        for (int valeur : List.of(3, 2, 1)) {
            assertEquals(200, mvc.perform(put(poids).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"ponderation\":" + valeur + "}")).andReturn().getResponse().getStatus());
            assertEquals(valeur, communaute.getPonderation());
        }
        assertEquals(1, pnj.getPonderation());
        verify(repository, times(4)).save(aventure);
        clearInvocations(repository);
        for (String body : List.of("{}", "{\"nom\":\"   \",\"taille\":\"VILLE\"}", "{\"nom\":\"Camelot\"}",
                "{\"nom\":\"Camelot\",\"taille\":\"INCONNUE\"}")) {
            assertEquals(400, mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus());
        }
        for (String body : List.of("{}", "{\"ponderation\":0}", "{\"ponderation\":4}", "{\"ponderation\":1.5}")) {
            assertEquals(400, mvc.perform(put(poids).contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus());
        }
        assertEquals(404, mvc.perform(put(url + "/" + UUID.randomUUID() + "/ponderation").contentType(MediaType.APPLICATION_JSON)
                .content("{\"ponderation\":2}")).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(post("/aventure/" + UUID.randomUUID() + "/communaute").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nom\":\"Village\",\"taille\":\"VILLAGE\"}")).andReturn().getResponse().getStatus());
        verify(repository, never()).save(any());
    }
    @Test
    void createsAndEditsDetailsWithExistingCharactersAndRejectsInvalidReferences() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var arthur = new Personnage("Arthur", "Roi"); arthur.setId(UUID.randomUUID());
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var merlin = new Personnage("Merlin", "Mage"); merlin.setId(UUID.randomUUID());
        merlin.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of()));
        merlin.setEstJoueur(true);
        aventure.ajouterGroupe(arthur); aventure.ajouterGroupe(merlin);
        var mvc = MockMvcBuilders.standaloneSetup(new CommunauteController(
                new AjoutCommunauteUseCase(repository), new ModifierCommunauteUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/communaute";
        String body = """
                {"nom":"Camelot","taille":"VILLE","traitsDistinctifs":["Remparts","Tours"],
                 "estCelebrePour":"La Table ronde","calamiteActuelle":"Famine",
                 "lieuxInteret":["Château","Marché"],"valeurObjetLePlusCher":1234.50,
                 "dirigeantId":"%s","individusNotablesIds":["%s"]}
                """.formatted(arthur.getId(), merlin.getId());
        assertEquals(200, mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getStatus());
        var communaute = aventure.getCommunautes().getFirst();
        assertEquals(List.of("Remparts", "Tours"), communaute.getTraitsDistinctifs());
        assertEquals(List.of("Château", "Marché"), communaute.getLieuxInteret());
        assertEquals("La Table ronde", communaute.getEstCelebrePour());
        assertEquals("Famine", communaute.getCalamiteActuelle());
        assertEquals(new java.math.BigDecimal("1234.50"), communaute.getValeurObjetLePlusCher());
        assertSame(arthur, communaute.getDirigeant());
        assertSame(merlin, communaute.getIndividusNotables().getFirst());
        communaute.setId(UUID.randomUUID()); communaute.setPonderation(3);
        var cadrage = new aventure.solo.value.CadrageImage(2, 20, 80);
        communaute.setImageCadrage(cadrage);
        String update = url + "/" + communaute.getId();
        clearInvocations(repository);
        var invalidBodies = new LinkedHashMap<String, Integer>();
        invalidBodies.put(body.replace(arthur.getId().toString(), UUID.randomUUID().toString()), 404);
        invalidBodies.put(body.replace("1234.50", "-1"), 400);
        invalidBodies.put(body.replace("1234.50", "1.123"), 400);
        invalidBodies.put(body.replace("[\"Remparts\",\"Tours\"]", "[null]"), 400);
        invalidBodies.put(body.replace("[\"" + merlin.getId() + "\"]",
                "[\"" + merlin.getId() + "\",\"" + merlin.getId() + "\"]"), 400);
        for (var invalid : invalidBodies.entrySet()) {
            assertEquals(invalid.getValue(), mvc.perform(put(update).contentType(MediaType.APPLICATION_JSON)
                    .content(invalid.getKey())).andReturn().getResponse().getStatus());
            assertSame(communaute, aventure.getCommunautes().getFirst());
        }
        verify(repository, never()).save(any());
        assertEquals(200, mvc.perform(put(update).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nom\":\"Nouveau nom\",\"taille\":\"BOURGADE\",\"valeurObjetLePlusCher\":0}"))
                .andReturn().getResponse().getStatus());
        var edited = aventure.getCommunautes().getFirst();
        assertEquals(communaute.getId(), edited.getId()); assertEquals(3, edited.getPonderation());
        assertEquals(cadrage, edited.getImageCadrage());
        assertEquals("Nouveau nom", edited.getNom());
        assertTrue(edited.getTraitsDistinctifs().isEmpty()); assertTrue(edited.getLieuxInteret().isEmpty());
        assertNull(edited.getDirigeant()); assertTrue(edited.getIndividusNotables().isEmpty());
        assertEquals(new java.math.BigDecimal("0.00"), edited.getValeurObjetLePlusCher());
        assertEquals(2, aventure.getPersonnages().size());
        verify(repository).save(aventure);
    }

}
