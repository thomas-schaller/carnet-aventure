package aventure.solo.controller;

import aventure.solo.personnage.*;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class FicheEditionControllerTest {
    @Test
    void relaysCreationChoicesAndPreservesRemoteVersionConflictsAndValidationDetails() throws Exception {
        var service = mock(GestionPersonnageService.class);
        var mvc = MockMvcBuilders.standaloneSetup(new GestionPersonnageController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var json = JsonMapper.builder().build(); var body = json.readTree("{\"version\":2,\"name\":\"Arthur\"}");
        String href = "/api/v1/character-creations/123/identity";
        when(service.relayer("PUT", href, body)).thenThrow(new ErreurGestionPersonnage(409, "{\"detail\":\"Version périmée\"}"));
        mvc.perform(post("/gestion-personnage/appeler").contentType(MediaType.APPLICATION_JSON)
                .content("{\"method\":\"PUT\",\"href\":\"" + href + "\",\"body\":" + body + "}"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("Version périmée"));
        verify(service).relayer("PUT", href, body);
    }
}
