package aventure.solo.controller;

import aventure.solo.application.GererLieuxUseCase;
import aventure.solo.model.BlocPresentation;
import aventure.solo.model.Lieu;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/univers/{universId}/lieux")
public class LieuController {
    private final GererLieuxUseCase useCase;

    public LieuController(GererLieuxUseCase useCase) {
        this.useCase = useCase;
    }

    public record SaisieLieu(UUID parentId, String nom, String type, List<BlocPresentation> blocs) { }

    @GetMapping
    public List<Lieu.Resume> lister(@PathVariable("universId") UUID universId) {
        return useCase.lister(universId);
    }

    @GetMapping("/{id}")
    public Lieu consulter(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id) {
        return useCase.consulter(universId, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Lieu creer(@PathVariable("universId") UUID universId, @RequestBody SaisieLieu saisie) {
        return useCase.creer(universId, saisie.parentId(), saisie.nom(), saisie.type(), NettoyageDocument.nettoyer(saisie.blocs()));
    }

    @PutMapping("/{id}")
    public Lieu modifier(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id, @RequestBody SaisieLieu saisie) {
        return useCase.modifier(universId, id, saisie.parentId(), saisie.nom(), saisie.type(), NettoyageDocument.nettoyer(saisie.blocs()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void retirer(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id) {
        useCase.retirer(universId, id);
    }
}
