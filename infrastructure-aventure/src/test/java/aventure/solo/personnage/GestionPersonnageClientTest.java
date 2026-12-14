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
    void readsFinalDndValuesWithoutRecalculatingCreationRules() throws Exception {
        var id = UUID.randomUUID();
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, "{\"system\":\"DND_2024\",\"status\":\"FINALIZED\",\"links\":{\"sheet\":{\"href\":\"/api/v1/dnd/character-sheets/" + id + "\"}}}")).thenReturn(
                reponse(200, "{\"niveau\":4,\"caracteristiques\":{\"FORCE\":18},\"bonusCompetences\":{\"Athlétisme\":7}}"));
        var fiche = client.consulter(new ReferenceFiche(id, SystemeJeu.DND_5E_2024, "http://fiches"));
        assertTrue(fiche.isCreationValidee()); assertEquals(4, fiche.getNiveau());
        assertEquals(18, fiche.getCaracteristiques().get("FORCE")); assertEquals(7, fiche.getCompetences().get("ATHLETISME"));
        assertNull(fiche.getCreation()); assertTrue(fiche.getErreursCreation().isEmpty());
    }
    @Test
    void preservesExternalOneRingThresholdsAndTranslatesSkillRanks() throws Exception {
        var id = UUID.randomUUID();
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, "{\"system\":\"THE_ONE_RING_2E\",\"status\":\"FINALIZED\",\"links\":{\"sheet\":{\"href\":\"/api/v1/one-ring/character-sheets/" + id + "\"}}}")).thenReturn(
                reponse(200, "{\"attributs\":{\"corps\":6,\"coeur\":5,\"esprit\":3},\"seuilsReussite\":{\"corps\":13,\"coeur\":15,\"esprit\":17},\"competences\":{\"ART_GUERRE\":\"ADEPTE\",\"CHANT\":\"AUCUNE\"}}"));
        var fiche = client.consulter(new ReferenceFiche(id, SystemeJeu.ANNEAU_UNIQUE_V2, "http://fiches"));
        assertEquals(3, fiche.getCompetences().get("ART_DE_LA_GUERRE")); assertEquals(0, fiche.getCompetences().get("CHANT"));
        assertEquals(13, fiche.getValeursDerivees().get("SR_CORPS"));
    }
    @Test
    void rejectsUnknownExternalRanksWithAnExplicitServiceError() throws Exception {
        var id = UUID.randomUUID();
        when(http.send(any(HttpRequest.class), ArgumentMatchers.<HttpResponse.BodyHandler<String>>any())).thenReturn(
                reponse(200, "{\"system\":\"THE_ONE_RING_2E\",\"status\":\"FINALIZED\",\"links\":{\"sheet\":{\"href\":\"/api/v1/one-ring/character-sheets/" + id + "\"}}}")).thenReturn(
                reponse(200, "{\"attributs\":{\"corps\":6},\"competences\":{\"CHANT\":\"INCONNU\"}}"));
        var erreur = assertThrows(IllegalStateException.class, () -> client.consulter(
                new ReferenceFiche(id, SystemeJeu.ANNEAU_UNIQUE_V2, "http://fiches")));
        assertEquals("Rang de compétence externe invalide.", erreur.getMessage());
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
