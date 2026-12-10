package aventure.solo.moteur.oracle;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.model.evenement.CibleVide;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class TiragePondereTest {
    private MythicRandomEventGenerator generer(int focus, int total, int ticket) {
        return new MythicRandomEventGenerator(categorie -> "mot", new Random() {
            int appels;
            @Override public int nextInt(int bound) {
                if (appels++ == 0) { assertEquals(100, bound); return focus; }
                assertEquals(total, bound);
                assertTrue(ticket >= 0 && ticket < bound);
                return ticket;
            }
        });
    }

    @Test
    void givesCharactersExactlyOneTwoOrThreeTicketsWithoutDuplicatingThem() {
        var a = new Personnage("A", "");
        var b = new Personnage("B", ""); b.setPonderation(2);
        var c = new Personnage("C", ""); c.setPonderation(3);
        Map<String, Integer> comptes = new HashMap<>();
        for (int ticket = 0; ticket < 6; ticket++) {
            var event = generer(20, 6, ticket).generate(List.of(), List.of(a, b, c));
            comptes.merge(event.cible().decrire(), 1, Integer::sum);
        }
        assertEquals(Map.of("sur A", 1, "sur B", 2, "sur C", 3), comptes);
    }

    @Test
    void weightsOnlyActiveIntriguesAndExcludesResolvedAndFailedOnes() {
        var active = new Intrigue("Active A");
        var importante = new Intrigue("Active B"); importante.setPonderation(3);
        var resolue = new Intrigue("Résolue"); resolue.setPonderation(3); resolue.terminer();
        var echouee = new Intrigue("Échouée"); echouee.setPonderation(2); echouee.echouer();
        Map<String, Integer> comptes = new HashMap<>();
        for (int ticket = 0; ticket < 4; ticket++) {
            var event = generer(50, 4, ticket).generate(List.of(resolue, active, echouee, importante), List.of());
            comptes.merge(event.cible().decrire(), 1, Integer::sum);
        }
        assertEquals(Map.of("sur Active A", 1, "sur Active B", 3), comptes);
    }

    @Test
    void handlesEmptyListsAndTheAbsenceOfActiveIntrigues() {
        assertInstanceOf(CibleVide.class, generer(20, 0, 0).generate(List.of(), List.of()).cible());
        var resolue = new Intrigue("Résolue"); resolue.terminer();
        assertInstanceOf(CibleVide.class, generer(50, 0, 0).generate(List.of(resolue), List.of()).cible());
    }

    @Test
    void excludesPlayersFromEveryGroupTargetEvenWithAHighStoredWeight() {
        var joueur = new Personnage("Joueur", "");
        joueur.setPonderation(3);
        joueur.setFiche(new FichePersonnage(aventure.solo.value.SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of()));
        joueur.setEstJoueur(true);
        var pnj = new Personnage("PNJ", ""); pnj.setPonderation(2);
        for (int focus : List.of(0, 20, 40, 45)) {
            for (int ticket = 0; ticket < 2; ticket++) {
                assertEquals("sur PNJ", generer(focus, 2, ticket).generate(List.of(), List.of(joueur, pnj)).cible().decrire());
            }
        }
        assertInstanceOf(CibleVide.class, generer(20, 0, 0).generate(List.of(), List.of(joueur)).cible());
        joueur.setEstJoueur(false);
        assertEquals("sur Joueur", generer(20, 3, 0).generate(List.of(), List.of(joueur)).cible().decrire());
    }


    @Test
    void communitiesUseTheirWeightAlongsideNonPlayerCharacters() {
        var communaute = new Communaute("Camelot", aventure.solo.value.TailleCommunaute.VILLE);
        communaute.setPonderation(3);
        var pnj = new Personnage("Arthur", "Roi");
        Map<String, Integer> comptes = new HashMap<>();
        for (int ticket = 0; ticket < 4; ticket++) {
            var event = generer(20, 4, ticket).generate(List.of(), List.of(communaute, pnj));
            comptes.merge(event.cible().decrire(), 1, Integer::sum);
        }
        assertEquals(Map.of("sur Camelot", 3, "sur Arthur", 1), comptes);
    }

}
