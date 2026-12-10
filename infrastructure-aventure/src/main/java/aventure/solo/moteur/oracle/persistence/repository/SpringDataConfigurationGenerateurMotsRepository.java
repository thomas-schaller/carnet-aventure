package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.ConfigurationGenerateurMotsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpringDataConfigurationGenerateurMotsRepository extends JpaRepository<ConfigurationGenerateurMotsEntity, Integer> { }
