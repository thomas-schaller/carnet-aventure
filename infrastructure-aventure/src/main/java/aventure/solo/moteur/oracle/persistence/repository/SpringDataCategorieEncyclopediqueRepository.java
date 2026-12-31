package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.CategorieEncyclopediqueEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataCategorieEncyclopediqueRepository extends JpaRepository<CategorieEncyclopediqueEntity, UUID> {
    List<CategorieEncyclopediqueEntity> findAllByUniversId(UUID universId);
    Optional<CategorieEncyclopediqueEntity> findByUniversIdAndId(UUID universId, UUID id);
}
