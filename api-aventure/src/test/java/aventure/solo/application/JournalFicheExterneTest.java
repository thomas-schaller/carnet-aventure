package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.*;
import aventure.solo.moteur.oracle.port.*;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JournalFicheExterneTest {
    @Test
    void savesOneCharacterEventWithPlayerDiceAndAllowsNpcActions() {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var joueur = new Personnage("Arthur", "Roi"); joueur.setId(UUID.randomUUID());
        joueur.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of("FORCE", 16), Map.of("ATHLETISME", 5)));
        joueur.setEstJoueur(true); aventure.ajouterGroupe(joueur);
        var pnj = new Personnage("Merlin", "Mage"); pnj.setId(UUID.randomUUID()); aventure.ajouterGroupe(pnj);
        var id = UUID.randomUUID(); when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var journal = new JournalUseCase(repository, mock(FateOracle.class), mock(RandomEventGenerator.class), null,
                faces -> { if (faces == 10) return 10; return fail("Pas de second lancer pour le PJ"); }, Clock.systemUTC());
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.TEST_SCENE,
                "Départ", null, null, null, false, null, null, null, null));
        var choix = new ResolutionAction.Choix("", "ATHLETISME", 15, ResolutionAction.ModeJet.NORMAL, 0, 0, false, false);
        var commande = new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                "Grimper", null, null, joueur.getId(), true, choix, null, null, null,
                List.of(new ResolutionAction.GroupeJet(20, List.of(10))));
        journal.enregistrer(id, commande);
        journal.enregistrer(id, commande);
        assertEquals(2, aventure.getJournal().size());
        assertEquals("15", aventure.getJournal().getLast().donnees().get("total"));
        assertEquals("JOUEUR", aventure.getJournal().getLast().donnees().get("origineJet"));
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                "Parler", null, null, pnj.getId(), false, null, null, null, null));
        assertEquals("false", aventure.getJournal().getLast().donnees().get("estJoueur"));
        assertEquals(3, aventure.getJournal().size());
    }

    @Test
    void readsFreshValuesOnceAndKeepsHistoricalResultsWhenTheServiceChangesOrFails() {
        var repository = mock(AventureRepository.class); var fiches = mock(ConsultationFiches.class);
        var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var joueur = new Personnage("Arthur", "Roi"); joueur.setId(UUID.randomUUID());
        var reference = new ReferenceFiche(UUID.randomUUID(), SystemeJeu.DND_5E_2024, "http://fiches");
        joueur.setReferenceFiche(reference); joueur.setEstJoueur(true); aventure.ajouterGroupe(joueur);
        var id = UUID.randomUUID(); when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var journal = new JournalUseCase(repository, mock(FateOracle.class), mock(RandomEventGenerator.class), null,
                faces -> faces == 10 ? 10 : 12, Clock.systemUTC()).avecFichesExternes(fiches);
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.TEST_SCENE,
                "Traverser le pont", null, null, null, false, null, null, null, null));
        clearInvocations(repository);
        var commande = new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                "Escalader", null, null, joueur.getId(), true,
                new ResolutionAction.Choix(null, "ATHLETISME", 15, ResolutionAction.ModeJet.NORMAL, 0, 0, false, false), null, null, null);
        when(fiches.consulter(reference)).thenThrow(new IllegalStateException("Indisponible"));
        assertThrows(IllegalStateException.class, () -> journal.enregistrer(id, commande));
        assertEquals(1, aventure.getJournal().size()); verify(repository, never()).save(any());
        doReturn(FichePersonnage.lectureExterne(SystemeJeu.DND_5E_2024, 4,
                Map.of("FORCE", 18), Map.of("ATHLETISME", 7), Map.of(), true, 12L)).when(fiches).consulter(reference);
        journal.enregistrer(id, commande);
        var historique = aventure.getJournal().getLast();
        assertEquals("19", historique.donnees().get("total"));
        assertEquals(reference.id().toString(), historique.donnees().get("ficheId"));
        assertEquals("12", historique.donnees().get("versionCreationFiche"));
        assertTrue(historique.donnees().get("competencesFiche").contains("ATHLETISME=7"));
        clearInvocations(fiches);
        when(fiches.consulter(reference)).thenThrow(new IllegalStateException("Indisponible"));
        journal.enregistrer(id, commande); verifyNoInteractions(fiches);
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.NOTE,
                "Continuer le récit", null, null, null, false, null, null, null, null));
        assertEquals(historique, aventure.getJournal().get(1)); assertEquals(3, aventure.getJournal().size());
    }
}
