package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import aventure.solo.value.TailleCommunaute;
import org.junit.jupiter.api.Test;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class FichePersonnageTest {
    private FichePersonnage fiche(SystemeJeu systeme) {
        return new FichePersonnage(systeme, 1, Map.of(systeme == SystemeJeu.DND_5E_2024 ? "FORCE" : "CORPS", 5), Map.of("ATHLETISME", 2));
    }

    @Test
    void optionalSingleSheetCanBeReplacedAndRemoved() {
        var personnage = new Personnage("Arthur", "Roi");
        assertNull(personnage.getFiche());
        personnage.setFiche(fiche(SystemeJeu.DND_5E_2024));
        var replacement = new FichePersonnage(SystemeJeu.DND_5E_2024, 2, Map.of(), Map.of());
        personnage.setFiche(replacement);
        assertSame(replacement, personnage.getFiche());
        personnage.setFiche(null);
        assertNull(personnage.getFiche());
    }

    @Test
    void validatesSystemSpecificFieldsAndRangesWithoutRejectingNegativeDndBonuses() {
        assertEquals(-1, new FichePersonnage(SystemeJeu.DND_5E_2024, 20,
                Map.of("FORCE", 30), Map.of("ATHLETISME", -1)).getCompetences().get("ATHLETISME"));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(null, 1, Map.of(), Map.of()));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.DND_5E_2024, 21, Map.of(), Map.of()));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.ANNEAU_UNIQUE_V2, 0, Map.of(), Map.of()));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.ANNEAU_UNIQUE_V2, 1, Map.of("DEXTERITE", 3), Map.of()));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.ANNEAU_UNIQUE_V2, 1, Map.of(), Map.of("ATHLETISME", 7)));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of("CHANT", 2)));
        assertThrows(IllegalArgumentException.class, () -> new FichePersonnage(SystemeJeu.DND_5E_2024, 1, null, Map.of()));
    }

    @Test
    void sheetValuesCannotBeMutatedOutsideValidation() {
        var values = new HashMap<>(Map.of("FORCE", 12));
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, values, Map.of());
        values.put("FORCE", 99);
        assertEquals(12, fiche.getCaracteristiques().get("FORCE"));
        assertThrows(UnsupportedOperationException.class, () -> fiche.getCaracteristiques().put("FORCE", 99));
    }

    @Test
    void rejectsMismatchedSheetsAndSystemChangesIncludingCommunityMembers() {
        var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var personnage = new Personnage("Arthur", "Roi");
        personnage.setId(UUID.randomUUID());
        aventure.ajouterGroupe(personnage);
        assertThrows(IllegalArgumentException.class, () -> aventure.modifierFiche(personnage.getId(), fiche(SystemeJeu.ANNEAU_UNIQUE_V2)));
        assertNull(personnage.getFiche());
        aventure.modifierFiche(personnage.getId(), fiche(SystemeJeu.DND_5E_2024));
        assertThrows(IllegalArgumentException.class, () -> aventure.setSystemeJeu(SystemeJeu.ANNEAU_UNIQUE_V2));
        assertEquals(SystemeJeu.DND_5E_2024, aventure.getSystemeJeu());
        aventure.modifierFiche(personnage.getId(), null);
        aventure.setSystemeJeu(SystemeJeu.ANNEAU_UNIQUE_V2);
        var communaute = new Communaute("Village", TailleCommunaute.VILLAGE);
        personnage.setFiche(fiche(SystemeJeu.DND_5E_2024));
        communaute.setDirigeant(personnage);
        assertThrows(IllegalArgumentException.class, () -> aventure.ajouterGroupe(communaute));
        assertThrows(IllegalArgumentException.class, aventure::validerFiches);
    }
}
