package aventure.solo.des;

import aventure.solo.port.LanceurDes;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;

@Component
public class DiceRollerClient implements LanceurDes {
    private final HttpClient http;
    private final ObjectMapper json;
    private final URI endpoint;

    @org.springframework.beans.factory.annotation.Autowired
    public DiceRollerClient(ObjectMapper json, @Value("${dice.roller.url:http://localhost:18080}") String url) {
        this(json, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build(), url);
    }
    DiceRollerClient(ObjectMapper json, HttpClient http, String url) {
        this.json = json; this.http = http;
        this.endpoint = URI.create(url.replaceAll("/+$", "") + "/api/v1/rolls");
    }

    @Override public List<Integer> lancer(int faces, int quantite, int modificateur) {
        try {
            var corps = json.writeValueAsString(Map.of("groups", List.of(
                    Map.of("faces", faces, "quantity", quantite, "modifier", modificateur))));
            var req = HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(5))
                    .header("Content-Type", "application/json").header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(corps)).build();
            var rep = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (rep.statusCode() < 200 || rep.statusCode() >= 300)
                throw new IllegalStateException("Le lanceur de dés a refusé la requête.");
            var resultat = json.readTree(rep.body());
            var groupes = resultat.path("groups");
            var groupe = groupes.path(0);
            var valeurs = groupe.path("values");
            if (!groupes.isArray() || groupes.size() != 1 || groupe.path("faces").asInt() != faces ||
                    !groupe.path("modifier").isIntegralNumber() || groupe.path("modifier").asInt() != modificateur ||
                    !valeurs.isArray() || valeurs.size() != quantite)
                throw new IllegalStateException("Réponse du lanceur de dés incompatible.");
            var des = new ArrayList<Integer>();
            for (var valeur : valeurs) {
                if (!valeur.isIntegralNumber()) throw new IllegalStateException("Valeur de dé invalide.");
                des.add(valeur.intValue());
            }
            return List.copyOf(des);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Le lancer de dés a été interrompu.", ex);
        } catch (java.io.IOException | tools.jackson.core.JacksonException ex) {
            throw new IllegalStateException("Le lanceur de dés est indisponible.", ex);
        }
    }
}
