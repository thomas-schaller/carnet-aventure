package aventure.solo.controller;

import aventure.solo.application.GererIdentitesNarrativesUseCase;
import aventure.solo.model.BlocPresentation;
import aventure.solo.model.IdentiteNarrative;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/univers/{universId}/personnages")
public class IdentiteNarrativeController {
    private final GererIdentitesNarrativesUseCase useCase;

    public IdentiteNarrativeController(GererIdentitesNarrativesUseCase useCase) {
        this.useCase = useCase;
    }

    public record Saisie(String nom, String portrait, List<BlocPresentation> description, List<BlocPresentation> biographie) { }

    @GetMapping
    public List<IdentiteNarrative.Resume> lister(@PathVariable("universId") UUID universId) {
        return useCase.lister(universId);
    }

    @GetMapping("/{id}")
    public IdentiteNarrative consulter(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id) {
        return useCase.consulter(universId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public IdentiteNarrative creer(@PathVariable("universId") UUID universId, @RequestBody Saisie saisie) {
        return useCase.creer(universId, saisie.nom(), saisie.portrait(),
                NettoyageDocument.nettoyer(saisie.description()), NettoyageDocument.nettoyer(saisie.biographie()));
    }

    @PutMapping("/{id}")
    public IdentiteNarrative modifier(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id, @RequestBody Saisie saisie) {
        return useCase.modifier(universId, id, saisie.nom(), saisie.portrait(),
                NettoyageDocument.nettoyer(saisie.description()), NettoyageDocument.nettoyer(saisie.biographie()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void retirer(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id) {
        useCase.retirer(universId, id);
    }
}
