package aventure.solo.value;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SystemeJeuTest {
    @Test void accepteUnIdentifiantConfigureEtCompareParValeur() {
        assertEquals(new SystemeJeu("BRUME_1"), new SystemeJeu("BRUME_1"));
        assertEquals("BRUME_1", new SystemeJeu("BRUME_1").id());
        assertNotEquals(new SystemeJeu("BRUME_1"), new SystemeJeu("BRUME_2"));
    }

    @Test void normaliseLesDeuxAnciensIdentifiants() {
        assertEquals(new SystemeJeu("DND_2024"), new SystemeJeu("DND_5E_2024"));
        assertEquals(new SystemeJeu("THE_ONE_RING_2E"), new SystemeJeu("ANNEAU_UNIQUE_V2"));
    }

    @Test void refuseLesIdentifiantsInvalides() {
        for (String id : new String[]{null, "", "brume", "BRUME-1", " A", "A".repeat(33)})
            assertThrows(IllegalArgumentException.class, () -> new SystemeJeu(id));
    }
}
