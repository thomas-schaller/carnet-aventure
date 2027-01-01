package aventure.solo.model;

import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class IdentiteNarrativeTest {
    private final UUID id = UUID.randomUUID(), univers = UUID.randomUUID();
    private final BlocPresentation texte = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Voyageuse</p>", null);

    @Test void conserveIdentiteEtDocumentsIndependants() {
        var description = new ArrayList<>(List.of(texte));
        var personnage = new IdentiteNarrative(id, univers, "  Alia  ", null, description, List.of());
        description.clear();
        assertEquals("Alia", personnage.nom());
        assertEquals(List.of(texte), personnage.description());
        assertThrows(UnsupportedOperationException.class, () -> personnage.description().clear());
        var modifie = personnage.modifier("Alia de Brumeval", null, List.of(), List.of(texte));
        assertEquals(id, modifie.id());
        assertEquals(univers, modifie.universId());
        assertEquals(List.of(texte), modifie.biographie());
        assertTrue(modifie.description().isEmpty());
    }

    @Test void refuseIdentiteInvalideEtPortraitIncorrect() {
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, univers, " ", null, List.of(), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, univers, "a".repeat(256), null, List.of(), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, null, "Alia", null, List.of(), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, univers, "Alia", "https://example.com/image.png", List.of(), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, univers, "Alia", null, List.of(texte, texte), List.of()));
        assertThrows(IllegalArgumentException.class, () -> new IdentiteNarrative(id, univers, "Alia", null, List.of(), null));
    }
}
