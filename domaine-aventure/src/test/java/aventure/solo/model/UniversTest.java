package aventure.solo.model;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class UniversTest {
    @Test void conserveLaDescriptionEtLesBlocsLorsDesAutresModifications() {
        var original = new Univers(UUID.randomUUID(), "Monde", "Description historique", false);
        assertTrue(original.presentation().isEmpty());
        var texte = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p><strong>Histoire</strong></p>", null);
        var image = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
        var source = new java.util.ArrayList<>(java.util.List.of(image, texte));
        var enrichi = original.modifierPresentation(source);
        source.clear();
        assertEquals(java.util.List.of(image, texte), enrichi.presentation());
        assertEquals("Description historique", enrichi.description());
        assertEquals(enrichi.presentation(), enrichi.modifier("Autre", "Nouvelle description").archiver(true).presentation());
        assertTrue(enrichi.modifierPresentation(java.util.List.of()).presentation().isEmpty());
        assertThrows(IllegalArgumentException.class, () -> original.modifierPresentation(java.util.List.of(texte, texte)));
        assertThrows(IllegalArgumentException.class, () -> new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "", "data:image/svg+xml;base64,AAAA"));
        assertThrows(IllegalArgumentException.class, () -> new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "", "data:image/png;base64,AAAA"));
        assertThrows(IllegalArgumentException.class, () -> new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, " ", null));
    }

    @Test void refuseUnNomVide() {
        assertThrows(IllegalArgumentException.class, () -> new Univers(UUID.randomUUID(), "  ", "", false));
    }

    @Test void conserveSonIdentiteLorsDesModifications() {
        var id = UUID.randomUUID();
        var univers = new Univers(id, " Monde ", null, false);
        assertEquals("Monde", univers.nom());
        assertEquals("", univers.description());
        var archive = univers.modifier("Autre monde", "Description").archiver(true);
        assertEquals(id, archive.id());
        assertTrue(archive.archive());
        assertFalse(archive.archiver(false).archive());
    }
}
