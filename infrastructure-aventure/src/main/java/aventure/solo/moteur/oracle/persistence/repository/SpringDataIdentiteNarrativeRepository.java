package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.IdentiteNarrativeEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataIdentiteNarrativeRepository extends JpaRepository<IdentiteNarrativeEntity, UUID> {
    interface Resume {
        UUID getId();
        String getNom();
    }

    List<Resume> findAllByUniversId(UUID universId);
    Optional<IdentiteNarrativeEntity> findByUniversIdAndId(UUID universId, UUID id);
}
