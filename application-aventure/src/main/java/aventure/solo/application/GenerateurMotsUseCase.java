package aventure.solo.application;

import aventure.solo.port.*;
import java.net.URI;
import java.time.Instant;
import java.util.*;

public class GenerateurMotsUseCase {
    public record Etat(String url, boolean disponible, List<String> tables, String message, Instant dateTest) { }
    public record Paire(String table1, String table2, String mot1, String mot2, String url) { }
    private final ConfigurationGenerateurMotsRepository configuration;
    private final GenerateurMotsClient provider;
    private final String urlParDefaut;
    public GenerateurMotsUseCase(ConfigurationGenerateurMotsRepository configuration, GenerateurMotsClient provider, String urlParDefaut) {
        this.configuration = configuration; this.provider = provider; this.urlParDefaut = normaliserUrl(urlParDefaut);
    }
    public String urlActive() { return configuration.lireUrl().orElse(urlParDefaut); }
    public Etat consulter() { return tester(urlActive()); }
    public synchronized Etat configurerEtTester(String url) {
        String normalisee = normaliserUrl(url);
        configuration.enregistrerUrl(normalisee);
        return tester(normalisee);
    }
    private Etat tester(String url) {
        try {
            var tables = chargerTables(url);
            return new Etat(url, true, tables, tables.isEmpty() ? "Connexion réussie, mais le générateur ne fournit aucune table."
                    : "Connexion réussie : " + tables.size() + " table(s) disponible(s).", Instant.now());
        } catch (IllegalStateException exception) {
            return new Etat(url, false, List.of(), exception.getMessage(), Instant.now());
        }
    }
    private List<String> chargerTables(String url) {
        var tables = provider.listerTables(url);
        if (tables == null || tables.stream().anyMatch(t -> t == null || t.isBlank() || t.length() > 1000)) {
            throw new IllegalStateException("Le service ne fournit pas une liste de tables valide. Vérifiez son URL.");
        }
        return tables.stream().distinct().sorted(String.CASE_INSENSITIVE_ORDER).toList();
    }
    public Paire generer(String table1, String table2) {
        String url = urlActive();
        var tables = chargerTables(url);
        String seconde = table2 == null || table2.isBlank() ? table1 : table2;
        if (table1 == null || !tables.contains(table1) || !tables.contains(seconde)) {
            throw new IllegalArgumentException("Choisissez des tables disponibles sur le générateur. Testez la connexion pour actualiser la liste.");
        }
        String premier = motValide(provider.genererMot(url, table1));
        String second = motValide(provider.genererMot(url, seconde));
        return new Paire(table1, seconde, premier, second, url);
    }
    private static String motValide(String mot) {
        if (mot == null || mot.isBlank() || mot.length() > 2000) throw new IllegalStateException("Le générateur n’a pas renvoyé un mot valide. Réessayez.");
        return mot.trim();
    }
    public static String normaliserUrl(String url) {
        try {
            if (url == null || url.isBlank() || url.length() > 2000) throw new IllegalArgumentException();
            var uri = URI.create(url.trim());
            if (!("http".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme()))
                    || uri.getHost() == null || uri.getRawUserInfo() != null || uri.getRawQuery() != null || uri.getRawFragment() != null) {
                throw new IllegalArgumentException();
            }
            return uri.toString().replaceAll("/+$", "");
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("Saisissez une URL HTTP ou HTTPS valide pour le générateur, par exemple http://localhost:8080.");
        }
    }
}
