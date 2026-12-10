package aventure.solo.model;

import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class JournalTest {
    @Test
    void keepsHistoryWhenASceneIsCreatedAndAssociatesFutureEntriesWithTheNextScene() {
        var aventure = new Aventure("Voyage", 5);
        var entree = new EntreeJournal(UUID.randomUUID(), Instant.now(), 1,
                EntreeJournal.Type.NOTE, "Le voyage commence", Map.of());
        aventure.ajouterEntreeJournal(entree);
        assertEquals(1, aventure.getNumeroSceneEnPreparation());
        assertThrows(IllegalArgumentException.class, () -> aventure.ajouterEntreeJournal(entree));
        aventure.ajouterScene(new Scene("Départ", entree.contenu()));
        assertEquals(2, aventure.getNumeroSceneEnPreparation());
        assertEquals(List.of(entree), aventure.getJournal());
        assertThrows(UnsupportedOperationException.class, () -> aventure.getJournal().clear());
        assertThrows(IllegalArgumentException.class, () -> aventure.ajouterEntreeJournal(
                new EntreeJournal(UUID.randomUUID(), Instant.now(), 1, EntreeJournal.Type.NOTE, "Trop tard", Map.of())));
        var restored = new Aventure("Voyage", 5);
        restored.restaurerJournal(aventure.getJournal());
        assertEquals(aventure.getJournal(), restored.getJournal());
    }

    @Test
    void snapshotsDetailsAndRejectsEmptyEntries() {
        var details = new java.util.HashMap<>(Map.of("resultat", "6"));
        var entree = new EntreeJournal(UUID.randomUUID(), Instant.now(), 1,
                EntreeJournal.Type.DES, "1d6 : 6", details);
        details.put("resultat", "1");
        assertEquals("6", entree.donnees().get("resultat"));
        assertThrows(UnsupportedOperationException.class, () -> entree.donnees().clear());
        assertThrows(IllegalArgumentException.class, () -> new EntreeJournal(UUID.randomUUID(), Instant.now(),
                1, EntreeJournal.Type.NOTE, " ", Map.of()));
    }
}
