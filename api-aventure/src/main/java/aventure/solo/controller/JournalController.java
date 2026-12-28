package aventure.solo.controller;

import aventure.solo.application.JournalUseCase;
import aventure.solo.port.TestsPersonnages;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/aventure/{id}/journal")
public class JournalController {
    private final JournalUseCase useCase;
    public JournalController(JournalUseCase useCase) { this.useCase = useCase; }
    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE)
    public String indisponible(IllegalStateException erreur) { return erreur.getMessage(); }
    @ExceptionHandler(TestsPersonnages.CataloguePerime.class)
    @ResponseStatus(org.springframework.http.HttpStatus.CONFLICT)
    public String cataloguePerime(TestsPersonnages.CataloguePerime erreur) { return erreur.getMessage(); }
    @GetMapping
    public JournalUseCase.Vue lire(@PathVariable("id") UUID id) { return useCase.lire(id); }
    @PostMapping
    public JournalUseCase.Vue enregistrer(@PathVariable("id") UUID id, @RequestBody JournalUseCase.Commande commande) {
        return useCase.enregistrer(id, commande);
    }
    @GetMapping("/personnages/{personnageId}/tests")
    public TestsPersonnages.Catalogue catalogue(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId) {
        return useCase.catalogueTests(id, personnageId);
    }
    @PostMapping("/personnages/{personnageId}/tests/prepare")
    public TestsPersonnages.Preparation preparer(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId,
                                                 @RequestBody TestsPersonnages.Demande demande) {
        return useCase.preparerTest(id, personnageId, demande);
    }
    @PostMapping("/des")
    public JournalUseCase.Vue enregistrerDes(@PathVariable("id") UUID id, @RequestBody JournalUseCase.ResultatDes jet) {
        return useCase.enregistrerDes(id, jet);
    }
    @PostMapping("/scene")
    public JournalUseCase.Vue creerScene(@PathVariable("id") UUID id, @RequestBody JournalUseCase.CreationScene scene) {
        return useCase.creerScene(id, scene);
    }
}

