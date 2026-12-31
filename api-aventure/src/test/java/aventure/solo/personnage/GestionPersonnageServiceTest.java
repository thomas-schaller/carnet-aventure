package aventure.solo.personnage;

import aventure.solo.model.*;
import aventure.solo.port.*;
import aventure.solo.value.SystemeJeu;
import tools.jackson.databind.json.JsonMapper;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GestionPersonnageServiceTest {
    @Test
    void checksCompatibilityAndKeepsTheOriginalServiceWhenConfigurationChanges() {
        var configuration = mock(ConfigurationGestionPersonnageRepository.class);
        var client = mock(GestionPersonnageClient.class); var repository = mock(AventureRepository.class);
        var service = new GestionPersonnageService(configuration, client, repository, "http://fiches:8080/api/v1");
        when(configuration.lireUrl()).thenReturn(Optional.empty());
        var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(SystemeJeu.DND_2024);
        var personnage = new Personnage("Arthur", "Roi"); personnage.setId(UUID.randomUUID()); aventure.ajouterGroupe(personnage);
        var id = UUID.randomUUID(); var creation = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        when(client.creation("http://fiches:8080", creation)).thenReturn(JsonMapper.builder().build().readTree("{\"system\":\"THE_ONE_RING_2E\"}"));
        assertThrows(IllegalArgumentException.class, () -> service.rattacher(id, personnage.getId(), creation));
        assertNull(personnage.getReferenceFiche()); verify(repository, never()).save(any());
        when(client.creation("http://fiches:8080", creation)).thenReturn(JsonMapper.builder().build().readTree("{\"system\":\"DND_2024\"}"));
        var reference = service.rattacher(id, personnage.getId(), creation); personnage.setEstJoueur(true);
        assertEquals(creation, reference.id()); assertEquals("http://fiches:8080", reference.urlService());
        when(configuration.lireUrl()).thenReturn(Optional.of("http://nouveau"));
        service.relayer(id, personnage.getId(), "GET", "/api/v1", null);
        verify(client).appeler("http://fiches:8080", "GET", "/api/v1", null);
        assertThrows(IllegalArgumentException.class, () -> service.detacher(id, personnage.getId()));
        personnage.setEstJoueur(false); service.detacher(id, personnage.getId()); assertNull(personnage.getReferenceFiche());
        verify(client, never()).appeler(anyString(), eq("DELETE"), anyString(), any());
    }
    @Test
    void createsPlayerWithSheetInTheSameSaveAndRetriesWithoutDuplication() {
        var configuration = mock(ConfigurationGestionPersonnageRepository.class);
        var client = mock(GestionPersonnageClient.class);
        var repository = mock(AventureRepository.class);
        var service = new GestionPersonnageService(configuration, client, repository, "http://fiches:8080");
        when(configuration.lireUrl()).thenReturn(Optional.empty());
        var aventure = new Aventure("Voyage", 5);
        aventure.setSystemeJeu(SystemeJeu.DND_2024);
        var id = UUID.randomUUID(); var creation = UUID.randomUUID(); var personnageId = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        when(client.creation("http://fiches:8080", creation)).thenReturn(
                JsonMapper.builder().build().readTree("{\"system\":\"DND_2024\"}"));
        when(repository.save(aventure)).thenAnswer(invocation -> {
            aventure.getPersonnagesJoueurs().getFirst().setId(personnageId);
            return id;
        });
        assertEquals(personnageId, service.creerJoueur(id, "Arthur", creation));
        assertEquals(personnageId, service.creerJoueur(id, "Arthur", creation));
        var personnage = aventure.getPersonnagesJoueurs().getFirst();
        assertTrue(personnage.estJoueur());
        assertEquals(creation, personnage.getReferenceFiche().id());
        assertEquals(1, aventure.getPersonnages().size());
        verify(repository, times(1)).save(aventure);
    }
    @Test
    void persistsTheUrlEvenWhenTheRemoteServiceIsUnavailable() {
        var adresse = new java.util.concurrent.atomic.AtomicReference<String>();
        var configuration = new ConfigurationGestionPersonnageRepository() {
            public Optional<String> lireUrl() { return Optional.ofNullable(adresse.get()); }
            public void enregistrerUrl(String url) { adresse.set(url); }
        };
        var client = mock(GestionPersonnageClient.class);
        when(client.accueil("http://nouveau:8080")).thenThrow(new IllegalStateException("Indisponible"));
        var service = new GestionPersonnageService(configuration, client, mock(AventureRepository.class), "http://initial");
        var etat = service.configurer("http://nouveau:8080/api/v1/");
        assertFalse(etat.disponible()); assertEquals("http://nouveau:8080", adresse.get());
        assertEquals("Indisponible", etat.message());
        assertThrows(IllegalArgumentException.class, () -> service.configurer("file:///tmp/fiche"));
        assertEquals("http://nouveau:8080", adresse.get());
    }


    @Test void accepteUniquementLesSystemesPubliesEtNeFabriquePasDeCatalogue() {
        var configuration = mock(ConfigurationGestionPersonnageRepository.class);
        var client = mock(GestionPersonnageClient.class);
        var service = new GestionPersonnageService(configuration, client, mock(AventureRepository.class), "http://fiches");
        var json = JsonMapper.builder().build();
        when(configuration.lireUrl()).thenReturn(Optional.empty());
        when(client.accueil("http://fiches")).thenReturn(json.readTree("""
                {"links":{"systems":{"href":"/api/v1/rule-systems"}}}
                """));
        when(client.appeler("http://fiches", "GET", "/api/v1/rule-systems", null)).thenReturn(
                new GestionPersonnageClient.Reponse(200, json.readTree("""
                [{"system":"DND_2024","name":"D&D"},{"system":"BRUME_1","name":"Brume"}]
                """)));
        assertDoesNotThrow(() -> service.verifierSysteme(new SystemeJeu("BRUME_1")));
        assertThrows(IllegalArgumentException.class, () -> service.verifierSysteme(new SystemeJeu("ARCHIVE_1")));
        when(client.accueil("http://fiches")).thenThrow(new IllegalStateException("Indisponible"));
        assertThrows(IllegalStateException.class, () -> service.verifierSysteme(new SystemeJeu("BRUME_1")));
    }
}
