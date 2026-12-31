package aventure.solo.port;

import aventure.solo.model.ArticleEncyclopedique;
import aventure.solo.model.CategorieEncyclopedique;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EncyclopedieRepository {
    List<CategorieEncyclopedique> listerCategories(UUID universId);
    Optional<CategorieEncyclopedique> trouverCategorie(UUID universId, UUID id);
    CategorieEncyclopedique sauverCategorie(CategorieEncyclopedique categorie);
    List<ArticleEncyclopedique.Resume> listerArticles(UUID universId);
    Optional<ArticleEncyclopedique> trouverArticle(UUID universId, UUID id);
    ArticleEncyclopedique sauverArticle(ArticleEncyclopedique article);
}
