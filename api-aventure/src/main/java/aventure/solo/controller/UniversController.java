package aventure.solo.controller;

import aventure.solo.application.GererUniversUseCase;
import aventure.solo.model.Univers;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
public class UniversController {
    private final GererUniversUseCase useCase;

    public UniversController(GererUniversUseCase useCase) { this.useCase = useCase; }

    public record Saisie(String nom, String description) { }
    public record Archivage(boolean archive) { }
    public record Association(UUID universId) { }

    @GetMapping("/univers")
    public List<Univers> lister() { return useCase.lister(); }

    @GetMapping("/univers/{id}")
    public Univers consulter(@PathVariable("id") UUID id) { return useCase.trouver(id); }

    @PostMapping("/univers")
    @ResponseStatus(HttpStatus.CREATED)
    public Univers creer(@RequestBody Saisie saisie) { return useCase.creer(saisie.nom(), saisie.description()); }

    @PutMapping("/univers/{id}")
    public Univers modifier(@PathVariable("id") UUID id, @RequestBody Saisie saisie) {
        return useCase.modifier(id, saisie.nom(), saisie.description());
    }

    @PutMapping("/univers/{id}/archivage")
    public Univers archiver(@PathVariable("id") UUID id, @RequestBody Archivage archivage) {
        return useCase.archiver(id, archivage.archive());
    }

    @PutMapping("/aventure/{id}/univers")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void associer(@PathVariable("id") UUID id, @RequestBody Association association) {
        useCase.associer(id, association.universId());
    }
}
