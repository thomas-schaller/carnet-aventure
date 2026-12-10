package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.StatutIntrigue;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IntrigueUseCaseTest {
    @Test
    void createsAndUpdatesOnlyTheRequestedAdventureAndIntrigue() {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var ajout = new AjoutObjectifUseCase(repository);
        var premier = new Intrigue("Trouver le Graal");
        premier.setId(UUID.randomUUID());
        premier.setStatut(StatutIntrigue.RESOLVED);
        ajout.execute(id, premier);
        assertEquals(StatutIntrigue.ACTIVE, premier.getStatut());
        assertNull(premier.getId(), "Une création ne doit pas réutiliser un identifiant fourni par le client.");
        premier.setId(UUID.randomUUID());
        var second = new Intrigue("Trouver le Graal"); second.setId(UUID.randomUUID());
        aventure.ajouterObjectif(second);
        var modification = new ModifierObjectifUseCase(repository);
        modification.execute(id, premier.getId(), "Retrouver le Graal à Camelot", StatutIntrigue.RESOLVED);
        assertEquals("Retrouver le Graal à Camelot", premier.getDescription());
        assertEquals(StatutIntrigue.RESOLVED, premier.getStatut());
        assertEquals("Trouver le Graal", second.getDescription());
        assertEquals(StatutIntrigue.ACTIVE, second.getStatut());
        verify(repository, times(2)).save(aventure);
        clearInvocations(repository);
        assertThrows(IllegalArgumentException.class, () -> ajout.execute(id, new Intrigue("  ")));
        assertThrows(IllegalArgumentException.class, () -> modification.execute(id, premier.getId(), "x".repeat(5001), StatutIntrigue.ACTIVE));
        assertThrows(IllegalArgumentException.class, () -> modification.execute(id, premier.getId(), "Texte", null));
        assertThrows(NoSuchElementException.class, () -> modification.execute(id, UUID.randomUUID(), "Texte", StatutIntrigue.ACTIVE));
        assertThrows(NoSuchElementException.class, () -> modification.execute(UUID.randomUUID(), premier.getId(), "Texte", StatutIntrigue.ACTIVE));
        assertEquals("Retrouver le Graal à Camelot", premier.getDescription());
        assertEquals(StatutIntrigue.RESOLVED, premier.getStatut());
        verify(repository, never()).save(any());
    }
}
