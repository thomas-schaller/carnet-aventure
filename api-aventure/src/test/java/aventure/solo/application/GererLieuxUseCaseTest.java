package aventure.solo.application;

import aventure.solo.model.Lieu;
import aventure.solo.model.Univers;
import aventure.solo.port.LieuRepository;
import aventure.solo.port.UniversRepository;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GererLieuxUseCaseTest {
    private final UUID universId = UUID.randomUUID();
    private final UniversRepository univers = mock(UniversRepository.class);
    private final LieuRepository lieux = mock(LieuRepository.class);
    private final GererLieuxUseCase useCase = new GererLieuxUseCase(univers, lieux);

    GererLieuxUseCaseTest() {
        when(univers.findById(universId)).thenReturn(Optional.of(new Univers(universId, "Monde", "", false)));
    }

    @Test void refuseParentAbsentOuExterieur() {
        assertThrows(IllegalArgumentException.class, () -> useCase.creer(universId, UUID.randomUUID(), "Ville", null, List.of()));
        verify(lieux, never()).sauver(any());
    }

    @Test void refuseCycleIndirectEtRetraitDuParent() {
        var racine = new Lieu(UUID.randomUUID(), universId, null, "Région", null, List.of());
        var enfant = new Lieu(UUID.randomUUID(), universId, racine.id(), "Ville", null, List.of());
        when(lieux.trouver(universId, racine.id())).thenReturn(Optional.of(racine));
        when(lieux.lister(universId)).thenReturn(List.of(
                new Lieu.Resume(racine.id(), null, racine.nom(), null),
                new Lieu.Resume(enfant.id(), racine.id(), enfant.nom(), null)));
        assertThrows(IllegalArgumentException.class, () -> useCase.modifier(universId, racine.id(), enfant.id(), racine.nom(), null, List.of()));
        assertThrows(IllegalArgumentException.class, () -> useCase.retirer(universId, racine.id()));
        verify(lieux, never()).sauver(any());
        verify(lieux, never()).retirer(any(), any());
    }

    @Test void accepteParentValide() {
        var parent = UUID.randomUUID();
        when(lieux.lister(universId)).thenReturn(List.of(new Lieu.Resume(parent, null, "Région", null)));
        when(lieux.sauver(any())).thenAnswer(i -> i.getArgument(0));
        assertEquals(parent, useCase.creer(universId, parent, "Ville", null, List.of()).parentId());
    }
}
