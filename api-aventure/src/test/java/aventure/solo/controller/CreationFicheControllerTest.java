package aventure.solo.controller;

import aventure.solo.application.GererFichesPersonnageUseCase;
import aventure.solo.personnage.GestionPersonnageService;
import aventure.solo.model.ReferenceFiche;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CreationFicheControllerTest {
    @Test
    void rattachesAnExternalIdentityAndDetachesWithoutDeletingTheRemoteSheet() throws Exception {
        var useCase = mock(GererFichesPersonnageUseCase.class);
        var service = mock(GestionPersonnageService.class);
        var aventure = UUID.randomUUID(); var personnage = UUID.randomUUID(); var creation = UUID.randomUUID();
        when(service.rattacher(aventure, personnage, creation)).thenReturn(new ReferenceFiche(creation, SystemeJeu.DND_5E_2024, "http://localhost:8082"));
        var mvc = MockMvcBuilders.standaloneSetup(new FichePersonnageController(useCase, service)).setControllerAdvice(new ErreurModeleHandler()).build();
        String route = "/aventure/" + aventure + "/personnage/" + personnage + "/fiche";
        mvc.perform(put(route).contentType(MediaType.APPLICATION_JSON).content("{\"creationId\":\"" + creation + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(creation.toString()));
        verify(service).rattacher(aventure, personnage, creation);
        mvc.perform(delete(route)).andExpect(status().isOk()); verify(service).detacher(aventure, personnage);
        verifyNoInteractions(useCase);
        mvc.perform(post("/aventure/fiches/apercu").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isNotFound());
    }
}
