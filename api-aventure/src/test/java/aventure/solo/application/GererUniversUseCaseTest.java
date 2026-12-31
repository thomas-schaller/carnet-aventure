package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Univers;
import aventure.solo.port.AventureRepository;
import aventure.solo.port.UniversRepository;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GererUniversUseCaseTest {
    private final UniversRepository univers = mock(UniversRepository.class);
    private final AventureRepository aventures = mock(AventureRepository.class);
    private final GererUniversUseCase useCase = new GererUniversUseCase(univers, aventures);

    @Test void associeLeMemeUniversSansModifierLeSystemeNiLaNarration() {
        var id = UUID.randomUUID();
        when(univers.findById(id)).thenReturn(Optional.of(new Univers(id, "Monde", "", false)));
        for (var systeme : SystemeJeu.values()) {
            var aventure = new Aventure("Voyage", 5);
            aventure.setSystemeJeu(systeme);
            aventure.setNotes("Historique local");
            var aventureId = UUID.randomUUID();
            when(aventures.findById(aventureId)).thenReturn(Optional.of(aventure));
            useCase.associer(aventureId, id);
            assertEquals(id, aventure.getUniversId());
            assertEquals(systeme, aventure.getSystemeJeu());
            assertEquals("Historique local", aventure.getNotes());
            verify(aventures).save(aventure);
            useCase.associer(aventureId, null);
            assertNull(aventure.getUniversId());
        }
    }

    @Test void refuseLesNouvellesAssociationsAbsentesOuArchivees() {
        var id = UUID.randomUUID();
        var aventureId = UUID.randomUUID();
        var aventure = new Aventure("Voyage", 5);
        when(aventures.findById(aventureId)).thenReturn(Optional.of(aventure));
        when(univers.findById(id)).thenReturn(Optional.empty());
        assertThrows(java.util.NoSuchElementException.class, () -> useCase.associer(aventureId, id));
        when(univers.findById(id)).thenReturn(Optional.of(new Univers(id, "Monde", "", true)));
        assertThrows(IllegalArgumentException.class, () -> useCase.associer(aventureId, id));
        assertNull(aventure.getUniversId());
        verify(aventures, never()).save(any());
    }
}
