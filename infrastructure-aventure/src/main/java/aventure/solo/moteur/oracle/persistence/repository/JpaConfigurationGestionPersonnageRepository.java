package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.port.ConfigurationGestionPersonnageRepository;
import aventure.solo.moteur.oracle.persistence.entity.ConfigurationGestionPersonnageEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Repository
@Transactional
public class JpaConfigurationGestionPersonnageRepository implements ConfigurationGestionPersonnageRepository {
    private final SpringDataConfigurationGestionPersonnageRepository repository;
    public JpaConfigurationGestionPersonnageRepository(SpringDataConfigurationGestionPersonnageRepository repository) { this.repository = repository; }
    public Optional<String> lireUrl() { return repository.findById(1).map(ConfigurationGestionPersonnageEntity::getUrl); }
    public void enregistrerUrl(String url) { repository.save(new ConfigurationGestionPersonnageEntity(url)); }
}
