package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.CadrageImage;
import aventure.solo.port.AventureRepository;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ModifierImagePersonnageUseCaseTest {
    private static final String IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";

    @Test
    void addsReplacesAndRemovesOnlyTheSelectedPortrait() {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        var arthur = new Personnage("Arthur", "Roi"); arthur.setId(UUID.randomUUID());
        var merlin = new Personnage("Merlin", "Mage"); merlin.setId(UUID.randomUUID());
        aventure.ajouterGroupe(arthur); aventure.ajouterGroupe(merlin);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var useCase = new ModifierImagePersonnageUseCase(repository);
        var cadrage = new CadrageImage(2, 20, 80);
        useCase.execute(id, arthur.getId(), IMAGE, cadrage);
        assertEquals(cadrage, arthur.getImageCadrage());
        assertEquals(IMAGE, arthur.getImage());
        String replacement = "data:image/jpeg;base64,/9j/2Q==";
        useCase.execute(id, arthur.getId(), replacement);
        assertEquals(replacement, arthur.getImage());
        assertEquals(CadrageImage.CENTRE, arthur.getImageCadrage());
        assertNull(merlin.getImage());
        assertEquals("Roi", arthur.getDescription());
        assertNull(arthur.getFiche());
        useCase.execute(id, arthur.getId(), null);
        assertNull(arthur.getImage());
        verify(repository, times(3)).save(aventure);
        clearInvocations(repository);
        assertThrows(IllegalArgumentException.class, () -> useCase.execute(id, arthur.getId(), "data:image/svg+xml;base64,PHN2Zz4="));
        assertThrows(IllegalArgumentException.class, () -> useCase.execute(id, arthur.getId(), "data:image/png;base64,Ym9uam91cg=="));
        assertThrows(IllegalArgumentException.class, () -> useCase.execute(id, arthur.getId(), "data:image/png;base64," + "A".repeat(7_000_000)));
        assertThrows(NoSuchElementException.class, () -> useCase.execute(id, UUID.randomUUID(), IMAGE));
        assertThrows(NoSuchElementException.class, () -> useCase.execute(UUID.randomUUID(), arthur.getId(), IMAGE));
        assertThrows(IllegalArgumentException.class, () -> new CadrageImage(0.5, 50, 50));
        assertThrows(IllegalArgumentException.class, () -> new CadrageImage(5, 50, 50));
        assertThrows(IllegalArgumentException.class, () -> new CadrageImage(1, -1, 50));
        assertThrows(IllegalArgumentException.class, () -> new CadrageImage(Double.NaN, 50, 50));
        verify(repository, never()).save(any());
    }
}
