package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.ArticleEncyclopedique;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "article_encyclopedique", indexes = @Index(columnList = "univers_id"))
public class ArticleEncyclopediqueEntity {
    @Id private UUID id;
    @Column(name = "univers_id", nullable = false) private UUID universId;
    @Column(nullable = false) private UUID categorieId;
    @Column(nullable = false) private String titre;

    @ElementCollection
    @CollectionTable(name = "article_encyclopedique_bloc", joinColumns = @JoinColumn(name = "article_id"))
    @OrderColumn(name = "ordre")
    private List<BlocPresentationEmbeddable> blocs = new ArrayList<>();

    protected ArticleEncyclopediqueEntity() { }

    public ArticleEncyclopediqueEntity(ArticleEncyclopedique article) {
        id = article.id(); universId = article.universId(); categorieId = article.categorieId(); titre = article.titre();
        blocs = new ArrayList<>(article.blocs().stream().map(BlocPresentationEmbeddable::new).toList());
    }

    public ArticleEncyclopedique toDomain() {
        return new ArticleEncyclopedique(id, universId, categorieId, titre, blocs.stream().map(BlocPresentationEmbeddable::toDomain).toList());
    }
}
