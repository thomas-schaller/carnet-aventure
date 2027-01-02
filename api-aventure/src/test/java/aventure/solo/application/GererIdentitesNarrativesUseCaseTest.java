package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.*;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GererIdentitesNarrativesUseCaseTest {
    private final UUID u = UUID.randomUUID(), id = UUID.randomUUID();
    private final UniversRepository univers = mock(UniversRepository.class);
    private final IdentiteNarrativeRepository personnages = mock(IdentiteNarrativeRepository.class);
    private final GererIdentitesNarrativesUseCase service = new GererIdentitesNarrativesUseCase(univers, personnages);

    GererIdentitesNarrativesUseCaseTest() {
        when(univers.findById(u)).thenReturn(Optional.of(new Univers(u, "Monde", "", false)));
        when(personnages.sauver(any())).thenAnswer(i -> i.getArgument(0));
    }

    @Test void creeConsulteModifieEtRetireDansUnivers() {
        var cree = service.creer(u, "Alia", null, List.of(), List.of());
        assertEquals(u, cree.universId());
        assertNotNull(cree.id());
        when(personnages.trouver(u, cree.id())).thenReturn(Optional.of(cree));
        when(personnages.lister(u)).thenReturn(List.of(new IdentiteNarrative.Resume(cree.id(), cree.nom())));
        assertEquals(cree, service.consulter(u, cree.id()));
        assertEquals(1, service.lister(u).size());
        var modifie = service.modifier(u, cree.id(), "Alia II", null, List.of(), List.of());
        assertEquals(cree.id(), modifie.id());
        assertEquals("Alia II", modifie.nom());
        service.retirer(u, cree.id());
        verify(personnages).retirer(u, cree.id());
    }

    @Test void refuseUniversInconnuEtIdentiteExterieure() {
        var autre = UUID.randomUUID();
        assertThrows(NoSuchElementException.class, () -> service.creer(autre, "Alia", null, List.of(), List.of()));
        assertThrows(NoSuchElementException.class, () -> service.lister(autre));
        assertThrows(NoSuchElementException.class, () -> service.consulter(u, id));
        assertThrows(NoSuchElementException.class, () -> service.modifier(u, id, "Alia", null, List.of(), List.of()));
        assertThrows(NoSuchElementException.class, () -> service.retirer(u, id));
        verify(personnages, never()).sauver(any());
        verify(personnages, never()).retirer(any(), any());
    }
}
