package aventure.solo.controller;

import aventure.solo.application.ModifierInformationsPersonnageUseCase;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class InformationsPersonnageControllerTest {
    @Test
    void editsAndAppendsForPlayersAndCommunityMembersWithoutReplacingTheirOtherData() throws Exception {
        var repository = mock(AventureRepository.class); var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        UUID id = UUID.randomUUID(); when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var joueur = new Personnage("Arthur", "Roi"); joueur.setId(UUID.randomUUID());
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of());
        joueur.setFiche(fiche); joueur.setEstJoueur(true); joueur.ajouterHistorique("Couronné"); joueur.ajouterObjetInventaire("Épée");
        aventure.ajouterGroupe(joueur);
        var membre = new Personnage("Merlin", "Mage"); membre.setId(UUID.randomUUID());
        var communaute = new Communaute("Camelot", TailleCommunaute.VILLE); communaute.setDirigeant(membre); aventure.ajouterGroupe(communaute);
        var mvc = MockMvcBuilders.standaloneSetup(new InformationsPersonnageController(new ModifierInformationsPersonnageUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        for (var personnage : List.of(joueur, membre)) {
            String base = "/aventure/" + id + "/personnage/" + personnage.getId();
            assertEquals(200, mvc.perform(put(base + "/description").contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"Une nouvelle description\"}")).andReturn().getResponse().getStatus());
            assertEquals(200, mvc.perform(post(base + "/historique").contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"Une rencontre\"}")).andReturn().getResponse().getStatus());
            assertEquals(200, mvc.perform(post(base + "/inventaire").contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"Bouclier\"}")).andReturn().getResponse().getStatus());
            assertEquals("Une nouvelle description", personnage.getDescription());
        }
        assertEquals(List.of("Couronné", "Une rencontre"), joueur.getAllHistorique());
        assertEquals(List.of("Épée", "Bouclier"), joueur.getInventaire()); assertSame(fiche, joueur.getFiche()); assertTrue(joueur.estJoueur());
        assertSame(membre, communaute.getDirigeant());
        clearInvocations(repository);
        String base = "/aventure/" + id + "/personnage/" + joueur.getId();
        for (String endpoint : List.of("historique", "inventaire")) {
            assertEquals(400, mvc.perform(post(base + "/" + endpoint).contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\" \"}")).andReturn().getResponse().getStatus());
        }
        assertEquals(400, mvc.perform(put(base + "/description").contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"" + "x".repeat(2001) + "\"}")).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(put("/aventure/" + id + "/personnage/" + UUID.randomUUID() + "/description").contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"Autre\"}")).andReturn().getResponse().getStatus());
        verify(repository, never()).save(any());
    }
}
