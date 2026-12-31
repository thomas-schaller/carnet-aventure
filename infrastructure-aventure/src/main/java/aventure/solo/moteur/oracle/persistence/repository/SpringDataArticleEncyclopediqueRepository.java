package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.ArticleEncyclopediqueEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataArticleEncyclopediqueRepository extends JpaRepository<ArticleEncyclopediqueEntity, UUID> {
    interface Resume {
        UUID getId();
        UUID getCategorieId();
        String getTitre();
    }
    List<Resume> findAllByUniversId(UUID universId);
    Optional<ArticleEncyclopediqueEntity> findByUniversIdAndId(UUID universId, UUID id);
}
