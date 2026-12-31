package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.*;
import aventure.solo.moteur.oracle.port.*;
import aventure.solo.value.SystemeJeu;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JournalFicheExterneTest {
    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"DND_2024", "THE_ONE_RING_2E", "BRUME_1"})
    void delegatesBothCharacterTypesAndKeepsHistoricalResultsWithoutRerolling(String systemeId) {
        var repository = mock(AventureRepository.class);
        var tests = mock(TestsPersonnages.class);
        var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(new SystemeJeu(systemeId));
        var joueur = new Personnage("Arthur", "Roi"); joueur.setId(UUID.randomUUID());
        var reference = new ReferenceFiche(UUID.randomUUID(), new SystemeJeu(systemeId), "http://fiches");
        joueur.setReferenceFiche(reference); joueur.setEstJoueur(true); aventure.ajouterGroupe(joueur);
        var pnj = new Personnage("Merlin", "Mage"); pnj.setId(UUID.randomUUID());
        var refPnj = new ReferenceFiche(UUID.randomUUID(), new SystemeJeu(systemeId), "http://fiches");
        pnj.setReferenceFiche(refPnj); aventure.ajouterGroupe(pnj);
        var id = UUID.randomUUID(); when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var journal = new JournalUseCase(repository, mock(FateOracle.class), mock(RandomEventGenerator.class), null,
                faces -> { if (faces == 10) return 10; return fail("Pas de lancer local"); }, Clock.systemUTC()).avecTestsPersonnages(tests);
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.TEST_SCENE,
                "Départ", null, null, null, false, null, null, null, null));
        var demande = new TestsPersonnages.Demande(12, "test-opaque", Map.of("parametre", "valeur"));
        var des = List.of(List.of(10), List.of(3, 5));
        var resolution = new TestsPersonnages.Resolution(demande, des);
        var catalogue = new TestsPersonnages.Catalogue(12, List.of());
        when(tests.catalogue(reference)).thenReturn(catalogue);
        assertSame(catalogue, journal.catalogueTests(id, joueur.getId()));
        var preparation = new TestsPersonnages.Preparation(12, demande.test(), List.of(new TestsPersonnages.Groupe(20, 1)));
        when(tests.preparer(reference, demande)).thenReturn(preparation);
        assertSame(preparation, journal.preparerTest(id, joueur.getId(), demande));
        var commande = new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                "Grimper", null, null, joueur.getId(), true, demande, null, null, null, des, reference.id());
        clearInvocations(repository);
        when(tests.resoudre(reference, resolution)).thenThrow(new IllegalStateException("Indisponible"));
        assertThrows(IllegalStateException.class, () -> journal.enregistrer(id, commande));
        assertEquals(1, aventure.getJournal().size()); verify(repository, never()).save(any());
        var resultat = new TestsPersonnages.Resultat(19, true, "Réussite externe", Map.of("bonus", "7"));
        doReturn(resultat).when(tests).resoudre(reference, resolution);
        journal.enregistrer(id, commande);
        var historique = aventure.getJournal().getLast();
        assertEquals("19", historique.donnees().get("total"));
        assertEquals("JOUEUR", historique.donnees().get("origineJet"));
        assertEquals("12", historique.donnees().get("versionCreationFiche"));
        assertEquals(des.toString(), historique.donnees().get("desBruts"));
        assertTrue(historique.contenu().contains("Réussite externe"));
        clearInvocations(tests);
        journal.enregistrer(id, commande); verifyNoInteractions(tests);
        assertEquals(2, aventure.getJournal().size());
        when(tests.resoudre(refPnj, resolution)).thenReturn(resultat);
        journal.enregistrer(id, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                "Parler", null, null, pnj.getId(), true, demande, null, null, null, des, refPnj.id()));
        assertEquals("AUTOMATIQUE", aventure.getJournal().getLast().donnees().get("origineJet"));
        assertEquals(historique, aventure.getJournal().get(1));
        assertEquals(3, aventure.getJournal().size());
        assertThrows(IllegalArgumentException.class, () -> journal.enregistrer(id,
                new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.ACTION_PJ,
                        "Erreur", null, null, pnj.getId(), true, demande, null, null, null, des, reference.id())));
        assertEquals(3, aventure.getJournal().size());
    }
}
