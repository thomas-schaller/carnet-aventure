package aventure.solo.controller;

import aventure.solo.application.GererLieuxUseCase;
import aventure.solo.model.Lieu;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class LieuControllerTest {
    @Test void exposeCrudEtErreurs() throws Exception {
        var service = mock(GererLieuxUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new LieuController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var u = UUID.randomUUID();
        var id = UUID.randomUUID();
        var path = "/univers/" + u + "/lieux";
        var lieu = new Lieu(id, u, null, "Ville", null, List.of());
        var json = "{\"nom\":\"Ville\",\"blocs\":[]}";
        when(service.creer(u, null, "Ville", null, List.of())).thenReturn(lieu);
        when(service.lister(u)).thenReturn(List.of(new Lieu.Resume(id, null, "Ville", null)));
        when(service.consulter(u, id)).thenReturn(lieu);
        when(service.modifier(u, id, null, "Ville", null, List.of())).thenReturn(lieu);
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(id.toString()));
        mvc.perform(get(path)).andExpect(status().isOk()).andExpect(jsonPath("$[0].nom").value("Ville"));
        mvc.perform(get(path + "/" + id)).andExpect(status().isOk()).andExpect(jsonPath("$.blocs").isArray());
        mvc.perform(put(path + "/" + id).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isOk());
        mvc.perform(delete(path + "/" + id)).andExpect(status().isNoContent());
        verify(service).retirer(u, id);
        doThrow(new IllegalArgumentException("Sous-lieux présents")).when(service).retirer(u, id);
        mvc.perform(delete(path + "/" + id)).andExpect(status().isBadRequest());
        when(service.consulter(u, id)).thenThrow(new NoSuchElementException("Lieu introuvable"));
        mvc.perform(get(path + "/" + id)).andExpect(status().isNotFound());
    }

    @Test void nettoieLeHtmlEtRefuseLesImagesIncorporees() throws Exception {
        var service = mock(GererLieuxUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new LieuController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var u = UUID.randomUUID();
        var id = UUID.randomUUID();
        var path = "/univers/" + u + "/lieux";
        when(service.creer(eq(u), isNull(), eq("Ville"), isNull(), any())).thenAnswer(call ->
                new Lieu(id, u, null, "Ville", null, call.getArgument(4)));
        var json = "{\"nom\":\"Ville\",\"blocs\":[{\"id\":\"" + UUID.randomUUID() + "\",\"type\":\"TEXTE\",\"texte\":\"<p>Ville<script>x()</script></p>\"}]}";
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.blocs[0].texte").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("<script"))));
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(json.replace("<script>x()</script>", "<img src='https://example.com/image.png'>")))
                .andExpect(status().isBadRequest());
    }
}
