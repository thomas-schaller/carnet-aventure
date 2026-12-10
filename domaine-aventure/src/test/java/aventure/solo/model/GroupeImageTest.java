package aventure.solo.model;

import aventure.solo.value.TailleCommunaute;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class GroupeImageTest {
    private String image(int taille) {
        byte[] contenu = new byte[taille];
        contenu[0] = (byte) 255; contenu[1] = (byte) 216; contenu[2] = (byte) 255;
        return "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(contenu);
    }

    @Test
    void acceptsFiveMegabyteOriginalsForCharactersAndCommunitiesButRejectsOneExtraByte() {
        String limite = image(5 * 1024 * 1024);
        String tropGrande = image(5 * 1024 * 1024 + 1);
        // Both payloads have the same encoded length: validate the decoded byte limit too.
        assertEquals(limite.length(), tropGrande.length());
        for (Groupe groupe : new Groupe[] { new Personnage("Arthur", "Roi"), new Communaute("Camelot", TailleCommunaute.VILLE) }) {
            assertDoesNotThrow(() -> groupe.setImage(limite));
            assertSame(limite, groupe.getImage());
            assertThrows(IllegalArgumentException.class, () -> groupe.setImage(tropGrande));
            assertSame(limite, groupe.getImage());
        }
    }
}
