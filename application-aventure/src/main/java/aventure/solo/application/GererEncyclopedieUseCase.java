package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.EncyclopedieRepository;
import aventure.solo.port.UniversRepository;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

public class GererEncyclopedieUseCase {
    private final UniversRepository univers;
    private final EncyclopedieRepository repo;

    public GererEncyclopedieUseCase(UniversRepository univers, EncyclopedieRepository repo) {
        this.univers = univers;
        this.repo = repo;
    }

    private void verifierUnivers(UUID id) {
        univers.findById(id).orElseThrow(() -> new NoSuchElementException("Univers introuvable."));
    }

    private CategorieEncyclopedique categorie(UUID universId, UUID id) {
        return repo.trouverCategorie(universId, id).orElseThrow(() -> new NoSuchElementException("Catégorie introuvable dans cet univers."));
    }

    public List<CategorieEncyclopedique> listerCategories(UUID universId) {
        verifierUnivers(universId);
        return repo.listerCategories(universId);
    }

    private CategorieEncyclopedique enregistrerCategorie(CategorieEncyclopedique categorie) {
        if (repo.listerCategories(categorie.universId()).stream().anyMatch(c ->
                !c.id().equals(categorie.id()) && c.nom().equalsIgnoreCase(categorie.nom())))
            throw new IllegalArgumentException("Une catégorie porte déjà ce nom dans cet univers.");
        return repo.sauverCategorie(categorie);
    }

    public CategorieEncyclopedique creerCategorie(UUID universId, String nom) {
        verifierUnivers(universId);
        return enregistrerCategorie(new CategorieEncyclopedique(UUID.randomUUID(), universId, nom));
    }

    public CategorieEncyclopedique modifierCategorie(UUID universId, UUID id, String nom) {
        verifierUnivers(universId);
        return enregistrerCategorie(categorie(universId, id).renommer(nom));
    }

    public List<ArticleEncyclopedique.Resume> listerArticles(UUID universId) {
        verifierUnivers(universId);
        return repo.listerArticles(universId);
    }

    public ArticleEncyclopedique consulterArticle(UUID universId, UUID id) {
        verifierUnivers(universId);
        return repo.trouverArticle(universId, id).orElseThrow(() -> new NoSuchElementException("Article introuvable dans cet univers."));
    }

    public ArticleEncyclopedique creerArticle(UUID universId, UUID categorieId, String titre, List<BlocPresentation> blocs) {
        verifierUnivers(universId);
        categorie(universId, categorieId);
        return repo.sauverArticle(new ArticleEncyclopedique(UUID.randomUUID(), universId, categorieId, titre, blocs));
    }

    public ArticleEncyclopedique modifierArticle(UUID universId, UUID id, UUID categorieId, String titre, List<BlocPresentation> blocs) {
        var article = consulterArticle(universId, id);
        categorie(universId, categorieId);
        return repo.sauverArticle(article.modifier(categorieId, titre, blocs));
    }
}
