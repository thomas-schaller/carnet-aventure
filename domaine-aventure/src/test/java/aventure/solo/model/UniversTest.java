package aventure.solo.model;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class UniversTest {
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
