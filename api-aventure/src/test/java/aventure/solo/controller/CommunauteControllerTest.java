package aventure.solo.controller;

import aventure.solo.application.*;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.TailleCommunaute;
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
        var mvc = MockMvcBuilders.standaloneSetup(new CommunauteController(new AjoutCommunauteUseCase(repository)),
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
}
