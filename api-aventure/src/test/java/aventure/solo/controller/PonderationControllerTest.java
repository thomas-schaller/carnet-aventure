package aventure.solo.controller;

import aventure.solo.application.ModifierPonderationUseCase;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.StatutIntrigue;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

class PonderationControllerTest {
    @Test
    void changesOnlyTheSelectedWeightsAndRejectsInvalidOrUnrelatedTargets() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var arthur = new Personnage("Arthur", "Roi"); arthur.setId(UUID.randomUUID());
        var autre = new Personnage("Arthur", "Autre personnage"); autre.setId(UUID.randomUUID());
        aventure.ajouterGroupe(arthur); aventure.ajouterGroupe(autre);
        var intrigue = new Intrigue("Trouver le Graal"); intrigue.setId(UUID.randomUUID()); intrigue.terminer();
        aventure.ajouterObjectif(intrigue);
        var mvc = MockMvcBuilders.standaloneSetup(new PonderationController(new ModifierPonderationUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String base = "/aventure/" + id;
        String personnageUrl = base + "/personnage/" + arthur.getId() + "/ponderation";
        String intrigueUrl = base + "/objectif/" + intrigue.getId() + "/ponderation";
        for (int poids : List.of(3, 2, 1)) {
            assertEquals(200, mvc.perform(put(personnageUrl).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"ponderation\":" + poids + "}")).andReturn().getResponse().getStatus());
            assertEquals(poids, arthur.getPonderation());
        }
        assertEquals(200, mvc.perform(put(intrigueUrl).contentType(MediaType.APPLICATION_JSON)
                .content("{\"ponderation\":2}")).andReturn().getResponse().getStatus());
        assertEquals(2, intrigue.getPonderation());
        assertEquals(StatutIntrigue.RESOLVED, intrigue.getStatut());
        assertEquals("Trouver le Graal", intrigue.getDescription());
        assertEquals("Roi", arthur.getDescription());
        assertEquals(1, autre.getPonderation());
        assertFalse(arthur.estJoueur());
        verify(repository, times(4)).save(aventure);
        clearInvocations(repository);
        for (String url : List.of(personnageUrl, intrigueUrl)) {
            for (String body : List.of("{}", "{\"ponderation\":null}", "{\"ponderation\":0}", "{\"ponderation\":4}", "{\"ponderation\":1.5}")) {
                assertEquals(400, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus());
            }
        }
        for (String url : List.of(base + "/personnage/" + UUID.randomUUID() + "/ponderation",
                base + "/objectif/" + UUID.randomUUID() + "/ponderation",
                "/aventure/" + UUID.randomUUID() + "/personnage/" + arthur.getId() + "/ponderation")) {
            assertEquals(404, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"ponderation\":3}")).andReturn().getResponse().getStatus());
        }
        arthur.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of()));
        arthur.setEstJoueur(true);
        assertEquals(400, mvc.perform(put(personnageUrl).contentType(MediaType.APPLICATION_JSON)
                .content("{\"ponderation\":3}")).andReturn().getResponse().getStatus());
        assertEquals(1, arthur.getPonderation());
        assertEquals(2, intrigue.getPonderation());
        verify(repository, never()).save(any());
    }
}
