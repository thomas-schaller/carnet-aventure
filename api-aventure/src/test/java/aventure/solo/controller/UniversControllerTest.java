package aventure.solo.controller;

import aventure.solo.application.GererUniversUseCase;
import aventure.solo.model.Univers;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class UniversControllerTest {
    @Test void exposeLeCatalogueEtAssociationFacultative() throws Exception {
        var service = mock(GererUniversUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new UniversController(service))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        var id = UUID.randomUUID();
        when(service.creer("Monde", "Description")).thenReturn(new Univers(id, "Monde", "Description", false));
        mvc.perform(post("/univers").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nom\":\"Monde\",\"description\":\"Description\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(id.toString()));
        var aventure = UUID.randomUUID();
        mvc.perform(put("/aventure/" + aventure + "/univers").contentType(MediaType.APPLICATION_JSON)
                .content("{\"universId\":\"" + id + "\"}")).andExpect(status().isNoContent());
        verify(service).associer(aventure, id);
        mvc.perform(put("/aventure/" + aventure + "/univers").contentType(MediaType.APPLICATION_JSON)
                .content("{\"universId\":null}")).andExpect(status().isNoContent());
        verify(service).associer(aventure, null);
    }
}
