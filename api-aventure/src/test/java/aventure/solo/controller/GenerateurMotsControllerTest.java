package aventure.solo.controller;

import aventure.solo.application.GenerateurMotsUseCase;
import aventure.solo.port.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class GenerateurMotsControllerTest {
    @Test
    void persistsTheUrlDiscoversAllTablesAndReportsUnavailableEmptyAndRecoveredServices() throws Exception {
        var url = new AtomicReference<String>();
        var configuration = new ConfigurationGenerateurMotsRepository() {
            public Optional<String> lireUrl() { return Optional.ofNullable(url.get()); }
            public void enregistrerUrl(String valeur) { url.set(valeur); }
        };
        var provider = mock(GenerateurMotsClient.class);
        when(provider.listerTables("http://localhost:8080")).thenReturn(List.of("description donjon", "noms", "noms"));
        var service = new GenerateurMotsUseCase(configuration, provider, "http://localhost:8080");
        var mvc = MockMvcBuilders.standaloneSetup(new GenerateurMotsController(service)).setControllerAdvice(new ErreurModeleHandler()).build();
        String route = "/configuration/generateur-mots";
        var response = mvc.perform(get(route)).andReturn().getResponse();
        assertEquals(200, response.getStatus()); assertTrue(response.getContentAsString().contains("description donjon"));
        assertEquals(List.of("description donjon", "noms"), service.consulter().tables());
        when(provider.listerTables("https://generateur.example")).thenThrow(new IllegalStateException("Service introuvable (HTTP 404)."));
        response = mvc.perform(post(route + "/tester").contentType(MediaType.APPLICATION_JSON)
                .content("{\"url\":\" https://generateur.example/ \"}")).andReturn().getResponse();
        assertEquals(200, response.getStatus()); assertTrue(response.getContentAsString().contains("\"disponible\":false"));
        assertTrue(response.getContentAsString().contains("404")); assertEquals("https://generateur.example", url.get());
        doReturn(List.of()).when(provider).listerTables("https://generateur.example");
        assertTrue(service.consulter().disponible()); assertTrue(service.consulter().tables().isEmpty());
        doReturn(List.of("objets", "lieux dignes d'intérêt")).when(provider).listerTables("https://generateur.example");
        when(provider.genererMot("https://generateur.example", "objets")).thenReturn("Clef");
        when(provider.genererMot("https://generateur.example", "lieux dignes d'intérêt")).thenReturn("Tour");
        var paire = service.generer("objets", "lieux dignes d'intérêt");
        assertEquals("Clef", paire.mot1()); assertEquals("Tour", paire.mot2()); assertEquals("https://generateur.example", paire.url());
        assertThrows(IllegalArgumentException.class, () -> service.generer("ACTIONS", "objets"));
        // Le choix est persistant, les tables sont toujours redemandées au service après un redémarrage.
        assertEquals("https://generateur.example", new GenerateurMotsUseCase(configuration, provider, "http://localhost:8080").consulter().url());
        for (String valeur : List.of("", "localhost:8080", "file:///tmp/test", "ftp://example.com", "http://x.test?q=1")) {
            String corps = "{\"url\":\"" + valeur + "\"}";
            assertEquals(400, mvc.perform(post(route + "/tester").contentType(MediaType.APPLICATION_JSON).content(corps)).andReturn().getResponse().getStatus());
            assertEquals("https://generateur.example", url.get());
        }
    }
}
