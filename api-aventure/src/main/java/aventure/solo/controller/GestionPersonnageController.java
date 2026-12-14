package aventure.solo.controller;

import aventure.solo.personnage.*;
import tools.jackson.databind.JsonNode;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
public class GestionPersonnageController {
    private final GestionPersonnageService service;
    public GestionPersonnageController(GestionPersonnageService service) { this.service = service; }
    public record ChoixUrl(String url) { }
    public record Appel(String method, String href, JsonNode body) { }
    @GetMapping("/configuration/gestion-personnage")
    public GestionPersonnageService.Etat consulter() { return service.tester(); }
    @PostMapping("/configuration/gestion-personnage/tester")
    public GestionPersonnageService.Etat configurer(@RequestBody ChoixUrl choix) { return service.configurer(choix.url()); }
    @PostMapping("/gestion-personnage/appeler")
    public ResponseEntity<JsonNode> appeler(@RequestBody Appel appel) {
        var resultat = service.relayer(appel.method(), appel.href(), appel.body());
        return ResponseEntity.status(resultat.statut()).body(resultat.corps());
    }
    @PostMapping("/aventure/{id}/personnage/{personnageId}/gestion-personnage/appeler")
    public ResponseEntity<JsonNode> appelerPersonnage(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Appel appel) {
        var resultat = service.relayer(id, personnageId, appel.method(), appel.href(), appel.body());
        return ResponseEntity.status(resultat.statut()).body(resultat.corps());
    }
}
