package aventure.solo.personnage;

import aventure.solo.model.ReferenceFiche;
import aventure.solo.value.SystemeJeu;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import java.net.http.*;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GestionPersonnageClientTest {
    private final HttpClient http = mock(HttpClient.class);
    private final GestionPersonnageClient client = new GestionPersonnageClient(JsonMapper.builder().build(), http);
    private HttpResponse<String> reponse(int code, String corps) {
        return new HttpResponse<>() {
            public int statusCode() { return code; }
            public String body() { return corps; }
            public HttpRequest request() { return null; }
            public java.util.Optional<HttpResponse<String>> previousResponse() { return java.util.Optional.empty(); }
            public HttpHeaders headers() { return HttpHeaders.of(java.util.Map.of(), (a, b) -> true); }
            public java.util.Optional<javax.net.ssl.SSLSession> sslSession() { return java.util.Optional.empty(); }
            public java.net.URI uri() { return java.net.URI.create("http://fiches"); }
            public HttpClient.Version version() { return HttpClient.Version.HTTP_1_1; }
        };
    }
    @Test
    void discoversSystemsAndConfinesLinksToTheConfiguredService() throws Exception {
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(reponse(200,
                "{\"links\":{\"systems\":{\"href\":\"/api/v1/rule-systems\"},\"creations\":{\"href\":\"/api/v1/character-creations\"}}}"));
        assertTrue(client.accueil("http://fiches:8082/api/v1/").has("links"));
        verify(http).send(argThat((HttpRequest r) -> r.uri().toString().equals("http://fiches:8082/api/v1") && r.timeout().orElseThrow().toSeconds() == 5), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
        for (String lien : new String[]{"https://autre/api/v1", "//autre/api/v1", "/api/v1/../secret", "/api/v1/%2e%2e/secret", "/actuator"})
            assertThrows(IllegalArgumentException.class, () -> client.appeler("http://fiches", "GET", lien, null));
        verifyNoMoreInteractions(http);
    }
    @Test
    void readsOnlyPresentationMetadataOfExternalSheets() throws Exception {
        var id = UUID.randomUUID();
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, "{\"system\":\"DND_2024\",\"status\":\"FINALIZED\",\"version\":12,\"links\":{\"sheet\":{\"href\":\"/api/v1/sheets/" + id + "\"}}}")).thenReturn(
                reponse(200, "{\"niveau\":4,\"caracteristiques\":{\"FORCE\":18},\"bonusCompetences\":{\"Athlétisme\":7}}"));
        var fiche = client.consulter(new ReferenceFiche(id, SystemeJeu.DND_5E_2024, "http://fiches"));
        assertTrue(fiche.isCreationValidee()); assertEquals(4, fiche.getNiveau());
        assertEquals(12L, fiche.getVersionExterne());
        assertTrue(fiche.getCaracteristiques().isEmpty()); assertTrue(fiche.getCompetences().isEmpty());
        assertTrue(fiche.getValeursDerivees().isEmpty());
    }

    @Test
    void delegatesCataloguePreparationAndResolutionToTheReferencedService() throws Exception {
        var id = UUID.randomUUID();
        var reference = new ReferenceFiche(id, SystemeJeu.ANNEAU_UNIQUE_V2, "http://fiches");
        var demande = new aventure.solo.port.TestsPersonnages.Demande(12, "opaque", java.util.Map.of());
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, "{\"version\":12,\"tests\":[{\"id\":\"opaque\",\"libelle\":\"Test\",\"categorie\":\"Compétence\",\"options\":[]}]}"),
                reponse(200, "{\"version\":12,\"test\":\"opaque\",\"groupes\":[{\"faces\":12,\"quantity\":2},{\"faces\":6,\"quantity\":3}]}"),
                reponse(200, "{\"total\":18,\"reussite\":true,\"description\":\"Résultat externe\",\"details\":{\"succes\":\"2\"}}"));
        assertEquals("opaque", client.catalogue(reference).tests().getFirst().id());
        assertEquals(3, client.preparer(reference, demande).groupes().getLast().quantity());
        var resultat = client.resoudre(reference, new aventure.solo.port.TestsPersonnages.Resolution(demande,
                java.util.List.of(java.util.List.of(1, 2), java.util.List.of(3, 4, 5))));
        assertTrue(resultat.reussite()); assertEquals("Résultat externe", resultat.description());
        var chemin = "http://fiches/api/v1/character-creations/" + id + "/tests";
        verify(http).send(argThat((HttpRequest r) -> r.uri().toString().equals(chemin) && r.method().equals("GET")), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
        verify(http).send(argThat((HttpRequest r) -> r.uri().toString().equals(chemin + "/prepare") && r.method().equals("POST")), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
        verify(http).send(argThat((HttpRequest r) -> r.uri().toString().equals(chemin + "/resolve") && r.method().equals("POST")), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any());
    }

    @Test
    void preservesCatalogueOptionPresentationMetadata() throws Exception {
        var reference = new ReferenceFiche(UUID.randomUUID(), SystemeJeu.DND_5E_2024, "http://fiches");
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, """
                        {"version":12,"tests":[{"id":"opaque","libelle":"Test","categorie":"Compétence","options":[
                          {"id":"difficulte","libelle":"Difficulté","type":"integer","defaut":"15","minimum":0,"maximum":null,
                           "choix":[{"valeur":"15","libelle":"Moyenne"}]},
                          {"id":"modificateur","libelle":"Bonus ou malus supplémentaire","type":"integer","defaut":"0",
                           "minimum":null,"maximum":null,"choix":[],"avancee":true}
                        ]}]}
                        """));
        var catalogue = client.catalogue(reference);
        var options = catalogue.tests().getFirst().options();
        assertFalse(options.getFirst().avancee());
        assertEquals("15", options.getFirst().defaut());
        assertEquals("15", options.getFirst().choix().getFirst().valeur());
        assertTrue(options.getLast().avancee());
        var json = JsonMapper.builder().build().readTree(JsonMapper.builder().build().writeValueAsString(catalogue));
        assertTrue(json.path("tests").get(0).path("options").get(1).path("avancee").asBoolean());
    }

    @Test
    void distinguishesRemoteCatalogueVersionConflictsFromInvalidOptions() throws Exception {
        var reference = new ReferenceFiche(UUID.randomUUID(), SystemeJeu.DND_5E_2024, "http://fiches");
        var demande = new aventure.solo.port.TestsPersonnages.Demande(12, "opaque", java.util.Map.of());
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(409, "{}"), reponse(400, "{}"));
        assertThrows(aventure.solo.port.TestsPersonnages.CataloguePerime.class, () -> client.preparer(reference, demande));
        assertThrows(IllegalArgumentException.class, () -> client.preparer(reference, demande));
    }

    @Test
    void preservesRemoteErrorsAndSignalsNetworkFailures() throws Exception {
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(reponse(409, "{\"detail\":\"Version périmée\"}"));
        var erreur = assertThrows(ErreurGestionPersonnage.class, () -> client.appeler("http://fiches", "PUT", "/api/v1/character-creations/123/identity", null));
        assertEquals(409, erreur.getStatut()); assertTrue(erreur.getCorps().contains("Version périmée"));
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenThrow(new java.net.http.HttpTimeoutException("timeout"));
        assertThrows(IllegalStateException.class, () -> client.accueil("http://fiches"));
    }
}

