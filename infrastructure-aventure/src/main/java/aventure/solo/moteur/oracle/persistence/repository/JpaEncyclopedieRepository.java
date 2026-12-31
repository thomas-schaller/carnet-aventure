package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.model.*;
import aventure.solo.port.EncyclopedieRepository;
import aventure.solo.moteur.oracle.persistence.entity.*;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Repository
@Transactional
public class JpaEncyclopedieRepository implements EncyclopedieRepository {
    private final SpringDataCategorieEncyclopediqueRepository categories;
    private final SpringDataArticleEncyclopediqueRepository articles;

    public JpaEncyclopedieRepository(SpringDataCategorieEncyclopediqueRepository categories, SpringDataArticleEncyclopediqueRepository articles) {
        this.categories = categories; this.articles = articles;
    }

    public List<CategorieEncyclopedique> listerCategories(UUID universId) {
        return categories.findAllByUniversId(universId).stream().map(CategorieEncyclopediqueEntity::toDomain)
                .sorted(Comparator.comparing(CategorieEncyclopedique::nom, String.CASE_INSENSITIVE_ORDER).thenComparing(CategorieEncyclopedique::id)).toList();
    }

    public Optional<CategorieEncyclopedique> trouverCategorie(UUID universId, UUID id) {
        return categories.findByUniversIdAndId(universId, id).map(CategorieEncyclopediqueEntity::toDomain);
    }

    public CategorieEncyclopedique sauverCategorie(CategorieEncyclopedique categorie) {
        return categories.save(new CategorieEncyclopediqueEntity(categorie)).toDomain();
    }

    public List<ArticleEncyclopedique.Resume> listerArticles(UUID universId) {
        return articles.findAllByUniversId(universId).stream().map(a -> new ArticleEncyclopedique.Resume(a.getId(), a.getCategorieId(), a.getTitre()))
                .sorted(Comparator.comparing(ArticleEncyclopedique.Resume::titre, String.CASE_INSENSITIVE_ORDER).thenComparing(ArticleEncyclopedique.Resume::id)).toList();
    }

    public Optional<ArticleEncyclopedique> trouverArticle(UUID universId, UUID id) {
        return articles.findByUniversIdAndId(universId, id).map(ArticleEncyclopediqueEntity::toDomain);
    }

    public ArticleEncyclopedique sauverArticle(ArticleEncyclopedique article) {
        return articles.save(new ArticleEncyclopediqueEntity(article)).toDomain();
    }
}
