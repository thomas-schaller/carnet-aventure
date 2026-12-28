package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.util.*;
import java.util.function.IntUnaryOperator;
import static org.junit.jupiter.api.Assertions.*;

class ResolutionActionTest {
    static IntUnaryOperator des(int... valeurs) {
        var iterateur = Arrays.stream(valeurs).iterator();
        return faces -> { int valeur = iterateur.nextInt(); assertTrue(valeur >= 1 && valeur <= faces); return valeur; };
    }
    private Personnage joueur(SystemeJeu systeme, Map<String, Integer> attributs, Map<String, Integer> competences) {
        var p = new Personnage("Héros", "Voyageur");
        p.setFiche(new FichePersonnage(systeme, 1, attributs, competences)); p.setEstJoueur(true); return p;
    }
    private ResolutionAction.Choix choix(String attribut, String competence, int seuil, ResolutionAction.ModeJet mode, boolean fatigue, boolean melancolique) {
        return new ResolutionAction.Choix(attribut, competence, seuil, mode, 0, 0, fatigue, melancolique);
    }
    @Test
    void dndUsesTheStoredSkillBonusWithoutAddingTheAbilityTwiceAndNoAutomaticCriticalOnChecks() {
        var p = joueur(SystemeJeu.DND_5E_2024, Map.of("FORCE", 16), Map.of("ATHLETISME", 5));
        var test = choix("FORCE", "ATHLETISME", 15, ResolutionAction.ModeJet.FAVORABLE, false, false);
        var resultat = ResolutionAction.resoudre(p, test, des(3, 10));
        assertTrue(resultat.reussite()); assertEquals("15", resultat.donnees().get("total"));
        assertFalse(ResolutionAction.resoudre(p, choix("FORCE", "", 25, ResolutionAction.ModeJet.NORMAL, false, false), des(20)).reussite());
        assertTrue(ResolutionAction.resoudre(p, choix("FORCE", "", 4, ResolutionAction.ModeJet.NORMAL, false, false), des(1)).reussite());
        p.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of("FORCE", 9), Map.of()));
        assertEquals("-1", ResolutionAction.resoudre(p, choix("FORCE", "", 10, ResolutionAction.ModeJet.NORMAL, false, false), des(10)).donnees().get("bonusFiche"));
    }
    @Test
    void anneauAppliesRunesWearyAndMiserableAndRecordsSuccessSymbols() {
        var p = joueur(SystemeJeu.ANNEAU_UNIQUE_V2, Map.of("CORPS", 5), Map.of("ATHLETISME", 2));
        assertTrue(ResolutionAction.resoudre(p, choix("CORPS", "ATHLETISME", 50, ResolutionAction.ModeJet.NORMAL, true, true), des(12, 1, 2)).reussite());
        assertFalse(ResolutionAction.resoudre(p, choix("CORPS", "ATHLETISME", 5, ResolutionAction.ModeJet.NORMAL, false, true), des(11, 6, 6)).reussite());
        var resultat = ResolutionAction.resoudre(p, choix("CORPS", "ATHLETISME", 15, ResolutionAction.ModeJet.NORMAL, true, false), des(7, 3, 6));
        assertFalse(resultat.reussite()); assertEquals("13", resultat.donnees().get("total"));
        assertFalse(ResolutionAction.resoudre(p, choix("CORPS", "ATHLETISME", 1, ResolutionAction.ModeJet.DEFAVORABLE, false, true), des(12, 11, 6, 6)).reussite());
        var favorise = ResolutionAction.resoudre(p, choix("CORPS", "ATHLETISME", 50, ResolutionAction.ModeJet.FAVORABLE, false, false), des(10, 12, 6, 6));
        assertTrue(favorise.reussite()); assertEquals("2", favorise.donnees().get("tengwars"));
    }
    @Test
    void resolvesASavingThrowFromPlayerDiceWithoutRerollAndRejectsIncompatibleGroups() {
        var p = joueur(SystemeJeu.DND_5E_2024, Map.of("FORCE", 16), Map.of("ATHLETISME", 5));
        p.setFiche(FichePersonnage.lectureExterne(SystemeJeu.DND_5E_2024, 1, Map.of("FORCE", 16),
                Map.of("ATHLETISME", 5), Map.of("JS_FORCE", 5), true));
        var choix = new ResolutionAction.Choix("FORCE", "", 15, ResolutionAction.ModeJet.FAVORABLE, 0, 0, false, false, true);
        var resultat = ResolutionAction.resoudreAvecDes(p, choix, List.of(new ResolutionAction.GroupeJet(20, List.of(3, 10))));
        assertTrue(resultat.reussite()); assertEquals("15", resultat.donnees().get("total"));
        assertEquals("SAUVEGARDE", resultat.donnees().get("typeTest"));
        assertThrows(IllegalArgumentException.class, () -> ResolutionAction.resoudreAvecDes(p, choix,
                List.of(new ResolutionAction.GroupeJet(6, List.of(3, 5)))));
        assertThrows(IllegalArgumentException.class, () -> ResolutionAction.resoudreAvecDes(p, choix,
                List.of(new ResolutionAction.GroupeJet(20, List.of(1, 2, 3)))));
        assertThrows(IllegalArgumentException.class, () -> ResolutionAction.resoudreAvecDes(p, choix,
                List.of(new ResolutionAction.GroupeJet(20, List.of(1, 21)))));
    }
    @Test
    void diceValidateNotationAndKeepIndividualResultsAndModifier() {
        var jet = JetDes.lancer(" 2d6 + 3 ", des(2, 6));
        assertEquals(List.of(2, 6), jet.resultats()); assertEquals(11, jet.total());
        assertEquals("1d100", JetDes.lancer("d100", des(100)).expression());
        for (String formule : List.of("0d6", "101d6", "1d1", "1d1001", "foo", "2d6+3d8")) {
            assertThrows(IllegalArgumentException.class, () -> JetDes.lancer(formule, faces -> fail("Aucun dé ne doit être lancé")));
        }
    }
}
