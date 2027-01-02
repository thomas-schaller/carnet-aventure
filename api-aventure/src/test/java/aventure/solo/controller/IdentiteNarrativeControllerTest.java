package aventure.solo.controller;

import aventure.solo.application.GererIdentitesNarrativesUseCase;
import aventure.solo.model.IdentiteNarrative;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class IdentiteNarrativeControllerTest {
    @Test void exposeCrudEtErreursSansDonneesDeJeu() throws Exception {
        var service = mock(GererIdentitesNarrativesUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new IdentiteNarrativeController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var u = UUID.randomUUID(); var id = UUID.randomUUID();
        var path = "/univers/" + u + "/personnages";
        var p = new IdentiteNarrative(id, u, "Alia", null, List.of(), List.of());
        var json = "{\"nom\":\"Alia\",\"description\":[],\"biographie\":[]}";
        when(service.creer(u, "Alia", null, List.of(), List.of())).thenReturn(p);
        when(service.modifier(u, id, "Alia", null, List.of(), List.of())).thenReturn(p);
        when(service.lister(u)).thenReturn(List.of(new IdentiteNarrative.Resume(id, "Alia")));
        when(service.consulter(u, id)).thenReturn(p);
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json)).andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(id.toString())).andExpect(jsonPath("$.systemeJeu").doesNotExist());
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$[0].nom").value("Alia")).andExpect(jsonPath("$[0].description").doesNotExist());
        mvc.perform(get(path + "/" + id)).andExpect(status().isOk()).andExpect(jsonPath("$.biographie").isArray()).andExpect(jsonPath("$.historique").doesNotExist());
        mvc.perform(put(path + "/" + id).contentType(MediaType.APPLICATION_JSON).content(json)).andExpect(status().isOk());
        mvc.perform(delete(path + "/" + id)).andExpect(status().isNoContent());
        verify(service).retirer(u, id);
        when(service.consulter(u, id)).thenThrow(new NoSuchElementException());
        mvc.perform(get(path + "/" + id)).andExpect(status().isNotFound());
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content("{\"nom\":\"Alia\"}")).andExpect(status().isBadRequest());
    }

    @Test void nettoieLesDeuxDocuments() throws Exception {
        var service = mock(GererIdentitesNarrativesUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new IdentiteNarrativeController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var u = UUID.randomUUID(); var id = UUID.randomUUID();
        var bloc = "{\"id\":\"" + UUID.randomUUID() + "\",\"type\":\"TEXTE\",\"texte\":\"<p>Alia<script>x()</script></p>\"}";
        var json = "{\"nom\":\"Alia\",\"description\":[" + bloc + "],\"biographie\":[" + bloc + "]}";
        when(service.creer(eq(u), eq("Alia"), isNull(), anyList(), anyList())).thenAnswer(c ->
                new IdentiteNarrative(id, u, "Alia", null, c.getArgument(3), c.getArgument(4)));
        mvc.perform(post("/univers/" + u + "/personnages").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.description[0].texte").value("<p>Alia</p>"))
                .andExpect(jsonPath("$.biographie[0].texte").value("<p>Alia</p>"));
        mvc.perform(post("/univers/" + u + "/personnages").contentType(MediaType.APPLICATION_JSON).content(json.replace("<script>x()</script>", "<img src='https://example.com/image.png'>")))
                .andExpect(status().isBadRequest());
    }
}
