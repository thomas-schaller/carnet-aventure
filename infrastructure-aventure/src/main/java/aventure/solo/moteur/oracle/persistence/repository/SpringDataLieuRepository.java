package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.LieuEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SpringDataLieuRepository extends JpaRepository<LieuEntity, UUID> {
    interface Resume {
        UUID getId();
        UUID getParentId();
        String getNom();
        String getType();
    }

    List<Resume> findAllByUniversId(UUID universId);
    Optional<LieuEntity> findByUniversIdAndId(UUID universId, UUID id);
}
