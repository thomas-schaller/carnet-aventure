package aventure.solo.controller;

import aventure.solo.application.TirerCaracteristiquesUseCase;
import aventure.solo.model.Aventure;
import aventure.solo.model.Personnage;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class TirageCaracteristiquesControllerTest {
    @Test void produitSixJetsDeQuatreDesSansGestionnaireEtControleLeContexte() throws Exception {
        var repository = mock(AventureRepository.class);
        var id = UUID.randomUUID(); var personnageId = UUID.randomUUID();
        var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var personnage = new Personnage("Arthur", ""); personnage.setId(personnageId); aventure.ajouterGroupe(personnage);
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var appels = new AtomicInteger();
        var useCase = new TirerCaracteristiquesUseCase(repository, faces -> {
            assertEquals(6, faces); return appels.getAndIncrement() % faces + 1;
        });
        var mvc = MockMvcBuilders.standaloneSetup(new TirageCaracteristiquesController(useCase)).setControllerAdvice(new ErreurModeleHandler()).build();
        var route = "/aventure/" + id + "/personnage/" + personnageId + "/tirages-caracteristiques";
        mvc.perform(post(route)).andExpect(status().isOk()).andExpect(content().json("[[1,2,3,4],[5,6,1,2],[3,4,5,6],[1,2,3,4],[5,6,1,2],[3,4,5,6]]"));
        assertEquals(24, appels.get());
        mvc.perform(post("/aventure/" + id + "/personnage/" + UUID.randomUUID() + "/tirages-caracteristiques")).andExpect(status().isNotFound());
        aventure.setSystemeJeu(SystemeJeu.ANNEAU_UNIQUE_V2);
        mvc.perform(post(route)).andExpect(status().isBadRequest());
        mvc.perform(post("/aventure/" + UUID.randomUUID() + "/personnage/" + personnageId + "/tirages-caracteristiques")).andExpect(status().isNotFound());
        assertEquals(24, appels.get());
        verify(repository, never()).save(any());
    }
}
