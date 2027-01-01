package aventure.solo.model;

import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class LieuTest {
    @Test void conserveIdentiteEtDocumentLorsDuDeplacement() {
        var id = UUID.randomUUID();
        var univers = UUID.randomUUID();
        var parent = UUID.randomUUID();
        var bloc = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Ville</p>", null);
        var lieu = new Lieu(id, univers, null, " Bree ", " Ville ", List.of(bloc));
        assertEquals("Bree", lieu.nom());
        assertEquals("Ville", lieu.type());
        var modifie = lieu.modifier(parent, "Bree", null, lieu.blocs());
        assertEquals(id, modifie.id());
        assertEquals(univers, modifie.universId());
        assertEquals(parent, modifie.parentId());
        assertNull(modifie.type());
        assertEquals(List.of(bloc), modifie.blocs());
    }

    @Test void refuseNomVideParentReflexifEtDocumentInvalide() {
        var id = UUID.randomUUID();
        var univers = UUID.randomUUID();
        assertThrows(IllegalArgumentException.class, () -> new Lieu(id, univers, null, " ", null, List.of()));
        assertThrows(IllegalArgumentException.class, () -> new Lieu(id, univers, id, "Bree", null, List.of()));
        assertThrows(IllegalArgumentException.class, () -> new Lieu(id, univers, null, "Bree", null, null));
        assertThrows(IllegalArgumentException.class, () -> new Lieu(id, null, null, "Bree", null, List.of()));
    }
}
