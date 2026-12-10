package aventure.solo.moteur.adapteur;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.reactive.function.client.*;
import reactor.core.publisher.Mono;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;

class WordProviderRestAdapterTest {
    @Test
    void usesTheActualGeneratorCategoryRouteAndReturnsItsWord() {
        var requete = new AtomicReference<ClientRequest>();
        var builder = WebClient.builder().exchangeFunction(request -> {
            requete.set(request);
            return Mono.just(ClientResponse.create(HttpStatus.OK).header("Content-Type", "text/plain").body("Explorer").build());
        });
        assertEquals("Explorer", new WordProviderRestAdapter(builder, "http://localhost:8080").genererMot("action1"));
        assertEquals("http://localhost:8080/api/words/action1", requete.get().url().toString());
    }
    @Test
    void reportsAnUnavailableGeneratorWithoutReturningAnInvalidWord() {
        var builder = WebClient.builder().exchangeFunction(request -> Mono.just(ClientResponse.create(HttpStatus.SERVICE_UNAVAILABLE).build()));
        assertThrows(IllegalStateException.class, () -> new WordProviderRestAdapter(builder, "http://localhost:8080").genererMot("description1"));
    }
    @Test
    void loadsTheAdvertisedTablesAndEncodesNamesWithSpacesAndAccents() {
        var requetes = new java.util.ArrayList<String>();
        var builder = WebClient.builder().exchangeFunction(request -> {
            requetes.add(request.url().toString());
            return Mono.just(request.url().getPath().endsWith("/categories")
                    ? ClientResponse.create(HttpStatus.OK).header("Content-Type", "application/json")
                        .body("[\"description donjon\",\"lieux d’intérêt\"]").build()
                    : ClientResponse.create(HttpStatus.OK).header("Content-Type", "text/plain").body("Tour").build());
        });
        var provider = new WordProviderRestAdapter(builder, "http://localhost:8080");
        assertEquals(java.util.List.of("description donjon", "lieux d’intérêt"), provider.listerTables("http://autre:9000"));
        assertEquals("Tour", provider.genererMot("http://autre:9000", "lieux d’intérêt"));
        assertEquals("http://autre:9000/api/words/categories", requetes.get(0));
        assertTrue(requetes.get(1).contains("lieux%20d"));
        var introuvable = new WordProviderRestAdapter(WebClient.builder().exchangeFunction(request ->
                Mono.just(ClientResponse.create(HttpStatus.NOT_FOUND).build())), "http://localhost:8080");
        assertTrue(assertThrows(IllegalStateException.class, () -> introuvable.listerTables("http://autre:9000")).getMessage().contains("404"));
    }

    @Test
    void existingOracleDrawsUseTheSavedUrlAndFollowChangesWithoutRestarting() {
        var url = new AtomicReference<>("http://premier:9000");
        var configuration = new aventure.solo.port.ConfigurationGenerateurMotsRepository() {
            public java.util.Optional<String> lireUrl() { return java.util.Optional.of(url.get()); }
            public void enregistrerUrl(String valeur) { url.set(valeur); }
        };
        var requete = new AtomicReference<ClientRequest>();
        var builder = WebClient.builder().exchangeFunction(request -> {
            requete.set(request);
            return Mono.just(ClientResponse.create(HttpStatus.OK).header("Content-Type", "text/plain").body("Explorer").build());
        });
        var provider = new WordProviderRestAdapter(builder, "http://localhost:8080", configuration);
        provider.genererMot("action1");
        assertEquals("http://premier:9000/api/words/action1", requete.get().url().toString());
        configuration.enregistrerUrl("http://second:9001");
        provider.genererMot("action2");
        assertEquals("http://second:9001/api/words/action2", requete.get().url().toString());
    }

}
