package aventure.solo.controller;

import aventure.solo.application.GererEncyclopedieUseCase;
import aventure.solo.model.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/univers/{universId}/encyclopedie")
public class EncyclopedieController {
    private final GererEncyclopedieUseCase useCase;

    public EncyclopedieController(GererEncyclopedieUseCase useCase) { this.useCase = useCase; }

    public record SaisieCategorie(String nom) { }
    public record SaisieArticle(UUID categorieId, String titre, List<BlocPresentation> blocs) { }

    @GetMapping("/categories")
    public List<CategorieEncyclopedique> categories(@PathVariable("universId") UUID universId) {
        return useCase.listerCategories(universId);
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategorieEncyclopedique creerCategorie(@PathVariable("universId") UUID universId, @RequestBody SaisieCategorie saisie) {
        return useCase.creerCategorie(universId, saisie.nom());
    }

    @PutMapping("/categories/{id}")
    public CategorieEncyclopedique modifierCategorie(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id, @RequestBody SaisieCategorie saisie) {
        return useCase.modifierCategorie(universId, id, saisie.nom());
    }

    @GetMapping("/articles")
    public List<ArticleEncyclopedique.Resume> articles(@PathVariable("universId") UUID universId) {
        return useCase.listerArticles(universId);
    }

    @GetMapping("/articles/{id}")
    public ArticleEncyclopedique article(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id) {
        return useCase.consulterArticle(universId, id);
    }

    @PostMapping("/articles")
    @ResponseStatus(HttpStatus.CREATED)
    public ArticleEncyclopedique creerArticle(@PathVariable("universId") UUID universId, @RequestBody SaisieArticle saisie) {
        if (saisie.categorieId() == null) throw new IllegalArgumentException("Une catégorie est obligatoire.");
        return useCase.creerArticle(universId, saisie.categorieId(), saisie.titre(), NettoyageDocument.nettoyer(saisie.blocs()));
    }

    @PutMapping("/articles/{id}")
    public ArticleEncyclopedique modifierArticle(@PathVariable("universId") UUID universId, @PathVariable("id") UUID id, @RequestBody SaisieArticle saisie) {
        if (saisie.categorieId() == null) throw new IllegalArgumentException("Une catégorie est obligatoire.");
        return useCase.modifierArticle(universId, id, saisie.categorieId(), saisie.titre(), NettoyageDocument.nettoyer(saisie.blocs()));
    }
}
