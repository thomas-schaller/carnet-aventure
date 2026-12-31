package aventure.solo.personnage;

import aventure.solo.model.*;
import aventure.solo.port.*;
import aventure.solo.value.SystemeJeu;
import tools.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.time.Instant;
import java.util.*;

@Service
public class GestionPersonnageService {
    private final ConfigurationGestionPersonnageRepository configuration;
    private final GestionPersonnageClient client;
    private final AventureRepository aventures;
    private final String defaut;
    public GestionPersonnageService(ConfigurationGestionPersonnageRepository configuration, GestionPersonnageClient client,
            AventureRepository aventures, @Value("${gestion.personnage.url:http://localhost:8082}") String defaut) {
        this.configuration = configuration; this.client = client; this.aventures = aventures;
        this.defaut = GestionPersonnageClient.normaliserUrl(defaut);
    }
    public String urlActive() { return configuration.lireUrl().orElse(defaut); }
    public record Etat(String url, boolean disponible, String message, Instant dateTest) { }
    public Etat tester() {
        String url = urlActive();
        try {
            systemes();
            return new Etat(url, true, "Connexion réussie au gestionnaire de personnages.", Instant.now());
        } catch (IllegalStateException | ErreurGestionPersonnage ex) {
            return new Etat(url, false, ex.getMessage(), Instant.now());
        }
    }
    public synchronized Etat configurer(String url) {
        configuration.enregistrerUrl(GestionPersonnageClient.normaliserUrl(url));
        return tester();
    }
    public JsonNode systemes() {
        String url = urlActive();
        var accueil = client.accueil(url);
        var resultat = client.appeler(url, "GET", accueil.path("links").path("systems").path("href").asString(), null).corps();
        if (!resultat.isArray()) throw new IllegalStateException("La liste des systèmes de jeu est invalide.");
        return resultat;
    }
    public void verifierSysteme(SystemeJeu systeme) {
        if (systeme == null) throw new IllegalArgumentException("Choisissez un système de jeu.");
        for (var definition : systemes()) {
            if (GestionPersonnageClient.identifiant(systeme).equals(definition.path("system").asString())) return;
        }
        throw new IllegalArgumentException("Ce système n’est pas disponible sur le gestionnaire de personnages.");
    }
    private Personnage personnage(Aventure aventure, UUID id) {
        return aventure.getPersonnages().stream().filter(p -> id.equals(p.getId())).findFirst()
                .orElseThrow(() -> new NoSuchElementException("Personnage introuvable dans cette aventure."));
    }
    private Aventure aventure(UUID id) {
        return aventures.findById(id).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
    }
    private ReferenceFiche verifierReference(Aventure aventure, UUID creationId) {
        if (creationId == null) throw new IllegalArgumentException("Choisissez une création ou une fiche.");
        String url = urlActive();
        var creation = client.creation(url, creationId);
        var systeme = GestionPersonnageClient.systeme(creation.path("system").asString());
        if (!Objects.equals(systeme, aventure.getSystemeJeu())) throw new IllegalArgumentException("La fiche doit utiliser le système de l’aventure.");
        return new ReferenceFiche(creationId, systeme, url);
    }
    public ReferenceFiche rattacher(UUID aventureId, UUID personnageId, UUID creationId) {
        var aventure = aventure(aventureId);
        var personnage = personnage(aventure, personnageId);
        var reference = verifierReference(aventure, creationId);
        personnage.setReferenceFiche(reference);
        aventures.save(aventure);
        return reference;
    }
    public UUID creerJoueur(UUID aventureId, String nom, UUID creationId) {
        if (nom == null || nom.isBlank()) throw new IllegalArgumentException("Renseignez le nom du personnage.");
        var aventure = aventure(aventureId);
        var reference = verifierReference(aventure, creationId);
        var existant = aventure.getPersonnages().stream()
                .filter(p -> reference.equals(p.getReferenceFiche())).findFirst();
        if (existant.isPresent()) {
            var personnage = existant.get();
            if (!personnage.estJoueur())
                throw new IllegalArgumentException("Cette fiche est déjà rattachée à un personnage non-joueur.");
            // Une répétition après une réponse perdue ne crée pas un deuxième joueur.
            return personnage.getId();
        }
        var personnage = new Personnage(nom.strip(), "");
        personnage.setReferenceFiche(reference);
        personnage.setEstJoueur(true);
        aventure.ajouterGroupe(personnage);
        aventures.save(aventure);
        return Objects.requireNonNull(personnage.getId(), "Identifiant du personnage non attribué.");
    }
    public void detacher(UUID aventureId, UUID personnageId) {
        var aventure = aventure(aventureId);
        personnage(aventure, personnageId).setReferenceFiche(null);
        aventures.save(aventure);
    }
    public GestionPersonnageClient.Reponse relayer(UUID aventureId, UUID personnageId, String methode, String href, JsonNode corps) {
        var personnage = personnage(aventure(aventureId), personnageId);
        var reference = personnage.getReferenceFiche();
        return client.appeler(reference == null ? urlActive() : reference.urlService(), methode, href, corps);
    }
    public GestionPersonnageClient.Reponse relayer(String methode, String href, JsonNode corps) {
        return client.appeler(urlActive(), methode, href, corps);
    }
}
