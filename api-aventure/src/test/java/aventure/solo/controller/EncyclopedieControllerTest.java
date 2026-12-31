package aventure.solo.controller;

import aventure.solo.application.GererEncyclopedieUseCase;
import aventure.solo.model.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class EncyclopedieControllerTest {
    @Test void creeDesArticlesAvecLiensDocumentairesEtRefuseLeContenuMultimedia() throws Exception {
        var service = mock(GererEncyclopedieUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new EncyclopedieController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        var u = UUID.randomUUID(); var cat = UUID.randomUUID(); var id = UUID.randomUUID(); var bloc = UUID.randomUUID();
        var path = "/univers/" + u + "/encyclopedie";
        var lien = path + "/articles/" + id;
        when(service.creerCategorie(u, "Histoire")).thenReturn(new CategorieEncyclopedique(cat, u, "Histoire"));
        mvc.perform(post(path + "/categories").contentType(MediaType.APPLICATION_JSON).content("{\"nom\":\"Histoire\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(cat.toString()));
        when(service.creerArticle(eq(u), eq(cat), eq("Origines"), any())).thenAnswer(call ->
                new ArticleEncyclopedique(id, u, cat, "Origines", call.getArgument(3)));
        var json = "{\"categorieId\":\"" + cat + "\",\"titre\":\"Origines\",\"blocs\":[{\"id\":\"" + bloc + "\",\"type\":\"TEXTE\",\"texte\":\"<p><a href='" + lien + "'>Suite</a><script>x()</script></p>\"}]}";
        mvc.perform(post(path + "/articles").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.blocs[0].texte").value(org.hamcrest.Matchers.containsString(lien)))
                .andExpect(jsonPath("$.blocs[0].texte").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("<script"))));
        mvc.perform(post(path + "/articles").contentType(MediaType.APPLICATION_JSON).content(json.replace("<script>x()</script>", "<img src='https://example.com/image.png'>")))
                .andExpect(status().isBadRequest());
        when(service.consulterArticle(u, id)).thenThrow(new NoSuchElementException("Article introuvable"));
        mvc.perform(get(path + "/articles/" + id)).andExpect(status().isNotFound());
    }
}
