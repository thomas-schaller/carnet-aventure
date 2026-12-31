package aventure.solo.model;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class PassageNarratifTest {
    @Test
    void namingACharacterPreservesExistingDialogueNamesWhileNewDialoguesUseTheNewName() {
        var personnage = new Personnage(null, "Un voyageur encapuchonné"); personnage.setId(UUID.randomUUID());
        var premier = new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DIALOGUE, "Bonjour", personnage.getId(), "Nom falsifié", null)
                .identifier(List.of(personnage), List.of());
        assertEquals("Inconnu", premier.nom());
        personnage.nommer("Éloi"); personnage.setCouleur("#234567");
        var reedition = new PassageNarratif(premier.id(), premier.type(), "Bonsoir", personnage.getId(), "Éloi", null)
                .identifier(List.of(personnage), List.of(premier));
        assertEquals("Inconnu", reedition.nom());
        var suivant = new PassageNarratif(UUID.randomUUID(), premier.type(), "À demain", personnage.getId(), null, null)
                .identifier(List.of(personnage), List.of());
        assertEquals("Éloi", suivant.nom());
        assertEquals(premier.personnageId(), suivant.personnageId());
    }

    @Test
    void rejectsForeignSpeakersEmptyTextsInvalidImagesColorsAndDuplicateIds() {
        UUID id = UUID.randomUUID();
        var dialogue = new PassageNarratif(id, PassageNarratif.Type.DIALOGUE, "Texte", UUID.randomUUID(), null, null);
        assertThrows(IllegalArgumentException.class, () -> dialogue.identifier(List.of(), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new PassageNarratif(id, PassageNarratif.Type.DESCRIPTION, " ", null, null, null));
        assertThrows(IllegalArgumentException.class, () -> new PassageNarratif(id, PassageNarratif.Type.DESCRIPTION, "Lieu", null, null, "javascript:alert(1)"));
        assertThrows(IllegalArgumentException.class, () -> new Personnage("A", "").setCouleur("red; color:transparent"));
        assertThrows(IllegalArgumentException.class, () -> PassageNarratif.preparer(List.of(dialogue, dialogue), List.of(), List.of()));
    }
}
