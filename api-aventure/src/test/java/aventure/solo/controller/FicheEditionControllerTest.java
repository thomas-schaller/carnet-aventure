package aventure.solo.controller;

import aventure.solo.application.GererFichesPersonnageUseCase;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class FicheEditionControllerTest {
    @Test
    void updatesOnlyCurrentValuesAndRejectsInvalidEditsWithoutChangingTheCharacter() throws Exception {
        var repository = mock(AventureRepository.class); var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var personnage = new Personnage("Arthur", "Roi"); personnage.setId(UUID.randomUUID());
        personnage.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of("FORCE", 16), Map.of("ATHLETISME", 5)));
        personnage.setEstJoueur(true); aventure.ajouterGroupe(personnage);
        UUID id = UUID.randomUUID(); when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var mvc = MockMvcBuilders.standaloneSetup(new FichePersonnageController(new GererFichesPersonnageUseCase(repository), new aventure.solo.mapper.PersonnageMapperImpl()))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/personnage/" + personnage.getId() + "/fiche/valeurs";
        String corps = "{\"niveau\":4,\"caracteristiques\":{\"FORCE\":20},\"competences\":{\"ATHLETISME\":7}}";
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(corps)).andReturn().getResponse().getStatus());
        assertEquals(4, personnage.getFiche().getNiveau()); assertEquals(20, personnage.getFiche().getCaracteristiques().get("FORCE"));
        assertTrue(personnage.estJoueur()); var fiche = personnage.getFiche(); clearInvocations(repository);
        assertEquals(400, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(corps.replace(":20", ":40"))).andReturn().getResponse().getStatus());
        assertSame(fiche, personnage.getFiche()); verify(repository, never()).save(any());
    }
}
