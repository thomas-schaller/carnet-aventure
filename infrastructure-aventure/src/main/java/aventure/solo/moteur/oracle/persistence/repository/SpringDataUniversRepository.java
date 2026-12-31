package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.UniversEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface SpringDataUniversRepository extends JpaRepository<UniversEntity, UUID> { }
