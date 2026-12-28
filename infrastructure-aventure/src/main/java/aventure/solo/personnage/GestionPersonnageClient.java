package aventure.solo.personnage;

import aventure.solo.model.*;
import aventure.solo.port.ConsultationFiches;
import aventure.solo.port.TestsPersonnages;
import aventure.solo.value.SystemeJeu;
import tools.jackson.databind.*;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.text.Normalizer;
import java.util.*;

/** Relais JSON et traduction de la fiche en vue de lecture pour le moteur du carnet. */
@Component
public class GestionPersonnageClient implements ConsultationFiches, TestsPersonnages {
    private final ObjectMapper json;
    private final HttpClient http;
    @org.springframework.beans.factory.annotation.Autowired
    public GestionPersonnageClient(ObjectMapper json) {
        this(json, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).followRedirects(HttpClient.Redirect.NEVER).build());
    }
    public GestionPersonnageClient(ObjectMapper json, HttpClient http) { this.json = json; this.http = http; }
    public record Reponse(int statut, JsonNode corps) { }

    private <T> T appelTest(ReferenceFiche reference, String methode, String suffixe, Object corps, Class<T> type) {
        try {
            return json.treeToValue(appeler(reference.urlService(), methode,
                    "/api/v1/character-creations/" + reference.id() + "/tests" + suffixe,
                    corps == null ? null : json.valueToTree(corps)).corps(), type);
        } catch (ErreurGestionPersonnage ex) {
            if (ex.getStatut() >= 400 && ex.getStatut() < 500)
                throw new IllegalArgumentException("Le gestionnaire a refusé le test : vérifiez la fiche et les options, puis rechargez le catalogue.", ex);
            throw new IllegalStateException("Le gestionnaire de personnages est indisponible.", ex);
        }
    }

    @Override public Catalogue catalogue(ReferenceFiche reference) {
        return appelTest(reference, "GET", "", null, Catalogue.class);
    }
    @Override public Preparation preparer(ReferenceFiche reference, Demande demande) {
        return appelTest(reference, "POST", "/prepare", demande, Preparation.class);
    }
    @Override public Resultat resoudre(ReferenceFiche reference, Resolution resolution) {
        return appelTest(reference, "POST", "/resolve", resolution, Resultat.class);
    }

    public static String normaliserUrl(String valeur) {
        try {
            var uri = URI.create(valeur == null ? "" : valeur.trim());
            if (!("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                    || uri.getHost() == null || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null)
                throw new IllegalArgumentException();
            var url = uri.toString().replaceAll("/+$", "");
            return url.endsWith("/api/v1") ? url.substring(0, url.length() - 7) : url;
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Saisissez une URL HTTP ou HTTPS valide pour le gestionnaire de personnages.");
        }
    }
    public Reponse appeler(String url, String methode, String href, JsonNode corps) {
        if (methode == null || !Set.of("GET", "POST", "PUT", "PATCH", "DELETE").contains(methode))
            throw new IllegalArgumentException("Méthode non autorisée.");
        // Les liens hypermédia restent confinés à l'API du service configuré.
        if (href == null || !(href.equals("/api/v1") || href.startsWith("/api/v1/"))
                || href.contains("..") || href.contains("%") || href.contains("\\") || href.contains("#"))
            throw new IllegalArgumentException("Lien du gestionnaire de personnages invalide.");
        try {
            var cible = URI.create(normaliserUrl(url) + href);
            var requete = HttpRequest.newBuilder(cible).timeout(Duration.ofSeconds(5))
                    .header("Accept", "application/json").header("Content-Type", "application/json")
                    .method(methode, corps == null || corps.isNull() ? HttpRequest.BodyPublishers.noBody()
                            : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(corps))).build();
            var resultat = http.send(requete, HttpResponse.BodyHandlers.ofString());
            if (resultat.statusCode() < 200 || resultat.statusCode() >= 300)
                throw new ErreurGestionPersonnage(resultat.statusCode(), resultat.body());
            return new Reponse(resultat.statusCode(), resultat.body().isBlank() ? json.nullNode() : json.readTree(resultat.body()));
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt(); throw new IllegalStateException("L’appel au gestionnaire a été interrompu.", ex);
        } catch (java.io.IOException | tools.jackson.core.JacksonException ex) {
            throw new IllegalStateException("Le gestionnaire de personnages est indisponible ou sa réponse est invalide.", ex);
        }
    }
    public JsonNode accueil(String url) {
        var accueil = appeler(url, "GET", "/api/v1", null).corps();
        if (!accueil.path("links").path("systems").path("href").isString()
                || !accueil.path("links").path("creations").path("href").isString())
            throw new IllegalStateException("La réponse ne correspond pas à l’API du gestionnaire de personnages.");
        return accueil;
    }
    public JsonNode creation(String url, UUID id) {
        return appeler(url, "GET", "/api/v1/character-creations/" + id, null).corps();
    }
    public static SystemeJeu systeme(String identifiant) {
        return switch (identifiant) {
            case "DND_2024" -> SystemeJeu.DND_5E_2024;
            case "THE_ONE_RING_2E" -> SystemeJeu.ANNEAU_UNIQUE_V2;
            default -> throw new IllegalArgumentException("Système de jeu non pris en charge par la résolution du carnet : " + identifiant);
        };
    }
    public static String identifiant(SystemeJeu systeme) {
        return switch (systeme) { case DND_5E_2024 -> "DND_2024"; case ANNEAU_UNIQUE_V2 -> "THE_ONE_RING_2E"; };
    }
    @Override
    public FichePersonnage consulter(ReferenceFiche reference) {
        var creation = creation(reference.urlService(), reference.id());
        if (systeme(creation.path("system").asString()) != reference.systemeJeu())
            throw new IllegalStateException("Le système de la fiche externe a changé.");
        if (!"FINALIZED".equals(creation.path("status").asString()))
            return FichePersonnage.lectureExterne(reference.systemeJeu(), 1, Map.of(), Map.of(), Map.of(), false);
        var lien = creation.path("links").path("sheet").path("href").asString();
        var fiche = appeler(reference.urlService(), "GET", lien, null).corps();
        var attributs = nombres(fiche.path(reference.systemeJeu() == SystemeJeu.DND_5E_2024 ? "caracteristiques" : "attributs"));
        var competences = new LinkedHashMap<String, Integer>();
        var derivees = new LinkedHashMap<String, Integer>();
        if (reference.systemeJeu() == SystemeJeu.DND_5E_2024) {
            competences.putAll(nombres(fiche.path("bonusCompetences")));
            nombres(fiche.path("jetsSauvegarde")).forEach((nom, valeur) -> derivees.put("JS_" + nom, valeur));
        } else {
            var rangs = Map.of("AUCUNE", 0, "NOVICE", 1, "APPRENTI", 2, "ADEPTE", 3, "EXPERT", 4, "MAITRE", 5, "LEGENDAIRE", 6);
            fiche.path("competences").properties().forEach(e -> {
                Integer rang;
                if (e.getValue().isIntegralNumber()) {
                    rang = e.getValue().intValue();
                } else {
                    rang = rangs.get(e.getValue().asString());
                }
                if (rang == null) throw new IllegalStateException("Rang de compétence externe invalide.");
                competences.put(cle(e.getKey()), rang);
            });
            nombres(fiche.path("seuilsReussite")).forEach((nom, valeur) -> derivees.put("SR_" + nom, valeur));
            fiche.path("favorites").forEach(nom -> derivees.put("FAVORI_" + cle(nom.asString()), 1));
        }
        if (attributs.isEmpty() || competences.isEmpty()) throw new IllegalStateException("Les valeurs de la fiche externe sont incomplètes.");
        return FichePersonnage.lectureExterne(reference.systemeJeu(), fiche.path("niveau").asInt(1), attributs, competences, derivees, true, creation.has("version") ? creation.path("version").asLong() : null);
    }
    private static Map<String, Integer> nombres(JsonNode valeurs) {
        var resultat = new LinkedHashMap<String, Integer>();
        valeurs.properties().forEach(e -> {
            if (!e.getValue().isIntegralNumber()) throw new IllegalStateException("Valeur numérique externe invalide.");
            resultat.put(cle(e.getKey()), e.getValue().intValue());
        });
        return resultat;
    }
    private static String cle(String valeur) {
        String cle = Normalizer.normalize(valeur, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_");
        return cle.equals("ART_GUERRE") ? "ART_DE_LA_GUERRE" : cle;
    }
}

