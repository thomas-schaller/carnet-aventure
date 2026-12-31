package aventure.solo.controller;

import aventure.solo.application.GererFichesPersonnageUseCase;
import aventure.solo.personnage.*;
import aventure.solo.dto.ReferenceFicheDTO;
import aventure.solo.value.SystemeJeu;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/aventure")
public class FichePersonnageController {
    private final GererFichesPersonnageUseCase useCase;
    private final GestionPersonnageService service;
    public FichePersonnageController(GererFichesPersonnageUseCase useCase, GestionPersonnageService service) {
        this.useCase = useCase; this.service = service;
    }
    public record DefinitionSysteme(String id, String libelle, List<String> caracteristiques, List<String> competences) { }
    public record ChoixSysteme(String systemeJeu) { }
    public record Rattachement(UUID creationId) { }
    public record CreationJoueur(String nom, UUID creationId) { }
    public record JoueurCree(UUID id) { }
    @PostMapping("/{id}/personnage-joueur")
    public JoueurCree creerJoueur(@PathVariable("id") UUID id, @RequestBody CreationJoueur choix) {
        return new JoueurCree(service.creerJoueur(id, choix.nom(), choix.creationId()));
    }
    @GetMapping("/systemes-jeu")
    public List<DefinitionSysteme> systemesJeu() {
        var resultat = new ArrayList<DefinitionSysteme>();
        for (var definition : service.systemes()) {
            // Champs historiques vides : aucune liste mécanique n’est maintenue dans le carnet.
            var systeme = GestionPersonnageClient.systeme(definition.path("system").asString());
            resultat.add(new DefinitionSysteme(systeme.id(), definition.path("name").asString(),
                    List.of(), List.of()));
        }
        return resultat;
    }
    @PutMapping("/{id}/systeme-jeu")
    public void modifierSysteme(@PathVariable("id") UUID id, @RequestBody ChoixSysteme choix) {
        var systeme = new SystemeJeu(choix.systemeJeu());
        service.verifierSysteme(systeme); useCase.modifierSysteme(id, systeme);
    }
    @PutMapping("/{id}/personnage/{personnageId}/fiche")
    public ReferenceFicheDTO rattacher(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Rattachement choix) {
        return ReferenceFicheDTO.from(service.rattacher(id, personnageId, choix.creationId()));
    }
    @DeleteMapping("/{id}/personnage/{personnageId}/fiche")
    public void detacher(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId) { service.detacher(id, personnageId); }
}

