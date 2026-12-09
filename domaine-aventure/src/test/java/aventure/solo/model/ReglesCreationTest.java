package aventure.solo.model;

import aventure.solo.model.creation.*;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class ReglesCreationTest {
    private ChoixCreation guerrier() {
        return new ChoixCreation(Map.of("classe", "GUERRIER", "origine", "SOLDAT", "espece", "NAIN", "methode", "STANDARD",
                "equipement", "Choix du livre", "aptitudes", "Style et bottes d’arme", "outils", "Jeu de dés"),
                Map.of("FORCE", 15, "DEXTERITE", 14, "CONSTITUTION", 13, "INTELLIGENCE", 8, "SAGESSE", 10, "CHARISME", 12),
                Map.of("FORCE", 2, "CONSTITUTION", 1), Map.of(),
                Map.of("competencesClasse", List.of("PERCEPTION", "SURVIE"), "langues", List.of("NAIN", "ELFIQUE")));
    }

    private ChoixCreation modifier(ChoixCreation c, String cle, String valeur) {
        var identite = new HashMap<>(c.identite()); identite.put(cle, valeur);
        return new ChoixCreation(identite, c.scoresBase(), c.ajustements(), c.rangs(), c.selections());
    }

    @Test
    void calculatesClassProficienciesBackgroundBonusesAndLevelOneHitPoints() {
        var resultat = ReglesCreation.calculer(SystemeJeu.DND_5E_2024, guerrier());
        assertEquals(List.of(), resultat.erreurs());
        assertEquals(17, resultat.caracteristiques().get("FORCE"));
        assertEquals(5, resultat.competences().get("ATHLETISME"));
        assertEquals(2, resultat.competences().get("PERCEPTION"));
        assertEquals(13, resultat.derivees().get("PV_INITIAUX"));
        assertEquals(5, resultat.derivees().get("SAUVEGARDE_FORCE"));
        assertEquals(12, resultat.derivees().get("PERCEPTION_PASSIVE"));
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of(), guerrier(), true);
        assertEquals("GUERRIER", fiche.getClasse());
        assertTrue(fiche.isCreationValidee());
        assertEquals(resultat.caracteristiques(), fiche.getCaracteristiques());
    }

    @Test
    void refusesInvalidClassScoresBackgroundBonusesAndUnauthorizedSkills() {
        assertFalse(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, modifier(guerrier(), "classe", "INVALIDE")).erreurs().isEmpty());
        var base = guerrier();
        var scores = new HashMap<>(base.scoresBase()); scores.put("FORCE", 18);
        var invalide = new ChoixCreation(base.identite(), scores, base.ajustements(), Map.of(), base.selections());
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of(), invalide, true));
        var bonus = new ChoixCreation(base.identite(), base.scoresBase(), Map.of("CHARISME", 2, "CONSTITUTION", 1), Map.of(), base.selections());
        assertFalse(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, bonus).erreurs().isEmpty());
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.DND_5E_2024, 2, Map.of(), Map.of(), base, true));
        assertFalse(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of(), invalide, false).isCreationValidee());
    }

    @Test
    void checksPointBuyAndRecordedDiceInsteadOfAcceptingArbitraryScores() {
        var base = modifier(guerrier(), "methode", "ACHAT");
        assertTrue(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, base).erreurs().isEmpty());
        var achat = new ChoixCreation(base.identite(), Map.of("FORCE", 15, "DEXTERITE", 15, "CONSTITUTION", 15,
                "INTELLIGENCE", 8, "SAGESSE", 8, "CHARISME", 8), base.ajustements(), Map.of(), base.selections());
        assertTrue(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, achat).erreurs().isEmpty());
        var des = modifier(guerrier(), "methode", "DES");
        assertFalse(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, des).erreurs().isEmpty());
        var jets = new HashMap<>(des.selections());
        jets.put("des_FORCE", List.of("6", "5", "4", "1"));
        jets.put("des_DEXTERITE", List.of("6", "4", "4", "1"));
        jets.put("des_CONSTITUTION", List.of("6", "4", "3", "1"));
        jets.put("des_INTELLIGENCE", List.of("3", "3", "2", "1"));
        jets.put("des_SAGESSE", List.of("4", "3", "3", "1"));
        jets.put("des_CHARISME", List.of("5", "4", "3", "1"));
        var tirage = new ChoixCreation(des.identite(), des.scoresBase(), des.ajustements(), Map.of(), jets);
        assertTrue(ReglesCreation.calculer(SystemeJeu.DND_5E_2024, tirage).erreurs().isEmpty());
    }

    @Test
    void offersAllCoreClassesAndValidatesEachClassSkillCount() {
        assertEquals(12, CatalogueCreation.CLASSES.size());
        assertEquals(16, CatalogueCreation.ORIGINES.size());
        for (var classe : CatalogueCreation.CLASSES) {
            var base = modifier(modifier(guerrier(), "classe", classe.id()), "ordre", "MARTIAL");
            base = modifier(base, "sorts", "Choix à consigner dans le livre");
            var selections = new HashMap<>(base.selections());
            var skills = classe.competences().stream().filter(n -> !List.of("ATHLETISME", "INTIMIDATION").contains(n)).limit(classe.nombreCompetences()).toList();
            selections.put("competencesClasse", skills);
            if (classe.id().equals("ROUBLARD")) selections.put("expertises", skills.subList(0, 2));
            var choix = new ChoixCreation(base.identite(), base.scoresBase(), base.ajustements(), Map.of(), selections);
            assertEquals(List.of(), ReglesCreation.calculer(SystemeJeu.DND_5E_2024, choix).erreurs(), classe.id());
        }
    }

    private ChoixCreation bardide() {
        return new ChoixCreation(Map.of("culture", "BARDIDE", "vocation", "CHAMPION", "vertu", "ASSURANCE", "typeRecompense", "ACERE",
                "recompense", "Épée", "age", "25", "equipement", "Épée, arc, équipement de voyage", "aptitudes", "Traits culturels et connaissance des ennemis"),
                Map.of("CORPS", 5, "COEUR", 7, "ESPRIT", 2), Map.of(), Map.of("CONNAISSANCES", 4),
                Map.of("armes", List.of("EPEES", "ARCS"), "favoriCulture", List.of("INSPIRATION"),
                        "favorisVocation", List.of("ATHLETISME", "PRESENCE"), "particularites", List.of("Fier", "Généreux")));
    }

    @Test
    void enforcesCulturalAttributesAndTheTenPointExperienceBudget() {
        var resultat = ReglesCreation.calculer(SystemeJeu.ANNEAU_UNIQUE_V2, bardide());
        assertEquals(List.of(), resultat.erreurs());
        assertEquals(10, resultat.derivees().get("EXPERIENCE_DEPENSEE"));
        assertEquals(25, resultat.derivees().get("ENDURANCE"));
        assertEquals(17, resultat.derivees().get("ESPOIR"));
        assertEquals(18, resultat.derivees().get("SR_ESPRIT"));
        assertEquals(2, resultat.competences().get("EPEES"));
        var base = bardide();
        var pasDeDepense = new ChoixCreation(base.identite(), base.scoresBase(), Map.of(), Map.of(), base.selections());
        assertFalse(ReglesCreation.calculer(SystemeJeu.ANNEAU_UNIQUE_V2, pasDeDepense).erreurs().isEmpty());
        var attributsInvalides = new ChoixCreation(base.identite(), Map.of("CORPS", 10, "COEUR", 10, "ESPRIT", 10), Map.of(), base.rangs(), base.selections());
        assertFalse(ReglesCreation.calculer(SystemeJeu.ANNEAU_UNIQUE_V2, attributsInvalides).erreurs().isEmpty());
    }
}
