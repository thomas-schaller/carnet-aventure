package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.NoSuchElementException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GererFichesPersonnageUseCaseTest {
    @Test
    void updatesOnlyTheRequestedCharacterAndRejectsOtherSystemsAndAdventures() {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var first = new Personnage("Arthur", "Roi");
        first.setId(UUID.randomUUID());
        var second = new Personnage("Merlin", "Mage");
        second.setId(UUID.randomUUID());
        aventure.ajouterGroupe(first);
        aventure.ajouterGroupe(second);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var useCase = new GererFichesPersonnageUseCase(repository);
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 3, Map.of(), Map.of());
        useCase.modifierFiche(id, second.getId(), fiche);
        assertNull(first.getFiche());
        assertSame(fiche, second.getFiche());
        verify(repository).save(aventure);
        clearInvocations(repository);
        aventure.modifierTypePersonnage(second.getId(), true);
        assertThrows(IllegalArgumentException.class, () -> useCase.modifierFiche(id, second.getId(), null));
        assertSame(fiche, second.getFiche());
        assertThrows(IllegalArgumentException.class, () -> useCase.modifierSysteme(id, SystemeJeu.ANNEAU_UNIQUE_V2));
        assertThrows(NoSuchElementException.class, () -> useCase.modifierFiche(id, UUID.randomUUID(), fiche));
        assertThrows(NoSuchElementException.class, () -> useCase.modifierFiche(UUID.randomUUID(), second.getId(), fiche));
        verify(repository, never()).save(any());
        aventure.modifierTypePersonnage(second.getId(), false);
        useCase.modifierFiche(id, second.getId(), null);
        useCase.modifierSysteme(id, SystemeJeu.ANNEAU_UNIQUE_V2);
        assertNull(second.getFiche());
        assertEquals(SystemeJeu.ANNEAU_UNIQUE_V2, aventure.getSystemeJeu());
    }

    @Test
    void creatingAnAdventureRequiresAGameSystem() {
        var repository = mock(AventureRepository.class);
        var useCase = new CreerAventureUseCase(repository, org.mockito.Mockito.mock(GererUniversUseCase.class));
        var aventure = new Aventure("Voyage", 5);
        assertThrows(IllegalArgumentException.class, () -> useCase.execute(aventure));
        verify(repository, never()).save(any());
        aventure.setSystemeJeu(SystemeJeu.ANNEAU_UNIQUE_V2);
        useCase.execute(aventure);
        verify(repository).save(aventure);
    }
}
