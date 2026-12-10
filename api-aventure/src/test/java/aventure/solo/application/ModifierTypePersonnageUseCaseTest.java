package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ModifierTypePersonnageUseCaseTest {
    @Test
    void changesOnlyTheSelectedCharacterTypeAndPreservesTheSheet() {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var first = new Personnage("Arthur", "Roi"); first.setId(UUID.randomUUID());
        var second = new Personnage("Merlin", "Mage"); second.setId(UUID.randomUUID());
        aventure.ajouterGroupe(first); aventure.ajouterGroupe(second);
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of());
        first.setFiche(fiche);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var useCase = new ModifierTypePersonnageUseCase(repository);
        useCase.execute(id, first.getId(), true);
        assertTrue(first.estJoueur());
        assertSame(first, aventure.getPersonnagesJoueurs().getFirst());
        assertEquals(1, aventure.getGroupes().size());
        assertSame(second, aventure.getGroupes().getFirst());
        assertFalse(second.estJoueur());
        assertSame(fiche, first.getFiche());
        useCase.execute(id, first.getId(), false);
        assertFalse(first.estJoueur());
        assertTrue(aventure.getPersonnagesJoueurs().isEmpty());
        assertEquals(2, aventure.getGroupes().size());
        verify(repository, times(2)).save(aventure);
        clearInvocations(repository);
        assertThrows(IllegalArgumentException.class, () -> useCase.execute(id, second.getId(), true));
        assertFalse(second.estJoueur());
        assertThrows(NoSuchElementException.class, () -> useCase.execute(id, UUID.randomUUID(), true));
        assertThrows(NoSuchElementException.class, () -> useCase.execute(UUID.randomUUID(), first.getId(), true));
        verify(repository, never()).save(any());
    }
}
