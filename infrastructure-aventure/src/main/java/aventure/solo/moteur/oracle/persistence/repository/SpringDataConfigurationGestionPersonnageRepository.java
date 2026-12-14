package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.moteur.oracle.persistence.entity.ConfigurationGestionPersonnageEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpringDataConfigurationGestionPersonnageRepository extends JpaRepository<ConfigurationGestionPersonnageEntity, Integer> { }
