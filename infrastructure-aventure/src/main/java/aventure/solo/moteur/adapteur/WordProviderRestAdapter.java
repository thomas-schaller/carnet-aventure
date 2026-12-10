package aventure.solo.moteur.adapteur;

import aventure.solo.port.GenerateurMotsClient;
import aventure.solo.port.ConfigurationGenerateurMotsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.web.reactive.function.client.*;
import java.time.Duration;
import java.util.List;

@Component
public class WordProviderRestAdapter implements GenerateurMotsClient {
    private final WebClient.Builder builder;
    private final String urlParDefaut;
    private final ConfigurationGenerateurMotsRepository configuration;
    @Autowired
    public WordProviderRestAdapter(WebClient.Builder builder, @Value("${generateur.mot.url:http://localhost:8080}") String baseUrl,
                                  ConfigurationGenerateurMotsRepository configuration) {
        this.builder = builder; this.urlParDefaut = baseUrl; this.configuration = configuration;
    }
    public WordProviderRestAdapter(WebClient.Builder builder, String baseUrl) { this(builder, baseUrl, null); }
    public String genererMot(String category) {
        String url = configuration == null ? urlParDefaut : configuration.lireUrl().orElse(urlParDefaut);
        return genererMot(url, category);
    }
    public String genererMot(String url, String category) {
        try {
            return client(url).get().uri("/api/words/{category}", category)
                    .retrieve().bodyToMono(String.class).block(Duration.ofSeconds(5));
        } catch (RuntimeException exception) { throw indisponible(exception); }
    }
    public List<String> listerTables(String url) {
        try {
            return client(url).get().uri("/api/words/categories")
                    .retrieve().bodyToMono(new ParameterizedTypeReference<List<String>>() { }).block(Duration.ofSeconds(5));
        } catch (RuntimeException exception) { throw indisponible(exception); }
    }
    private WebClient client(String url) { return builder.clone().baseUrl(url).build(); }
    private static IllegalStateException indisponible(RuntimeException cause) {
        String message = cause instanceof WebClientResponseException reponse && reponse.getStatusCode().value() == 404
                ? "Service de mots introuvable à cette adresse (HTTP 404). Vérifiez l’URL puis testez la connexion."
                : "Générateur de mots indisponible ou réponse invalide. Vérifiez l’URL et que le service est démarré, puis testez la connexion.";
        return new IllegalStateException(message, cause);
    }
}
