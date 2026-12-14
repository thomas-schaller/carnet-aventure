package aventure.solo.controller;

import aventure.solo.personnage.ErreurGestionPersonnage;
import aventure.solo.personnage.GestionPersonnageService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GestionPersonnageErreursControllerTest {
    @Test
    void transmetLeStatutEtLeDetailDuGestionnaireSansMasquerLesRefus() throws Exception {
        var service = mock(GestionPersonnageService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new GestionPersonnageController(service))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        var aventure = UUID.randomUUID(); var personnage = UUID.randomUUID();
        for (int statut : new int[]{422, 409, 503}) {
            when(service.relayer(eq(aventure), eq(personnage), eq("PUT"), eq("/api/v1/character-creations/c/attributes"), any()))
                    .thenThrow(new ErreurGestionPersonnage(statut, "{\"status\":" + statut + ",\"detail\":\"Choisir une arme pour chaque compétence de combat entraînée.\"}"));
            mvc.perform(post("/aventure/" + aventure + "/personnage/" + personnage + "/gestion-personnage/appeler")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"method\":\"PUT\",\"href\":\"/api/v1/character-creations/c/attributes\",\"body\":{\"version\":3}}"))
                    .andExpect(status().is(statut))
                    .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                    .andExpect(jsonPath("$.detail").value("Choisir une arme pour chaque compétence de combat entraînée."));
        }
    }
}
