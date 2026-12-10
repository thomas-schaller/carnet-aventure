package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.port.ConfigurationGenerateurMotsRepository;
import aventure.solo.moteur.oracle.persistence.entity.ConfigurationGenerateurMotsEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Optional;

@Repository
@Transactional
public class JpaConfigurationGenerateurMotsRepository implements ConfigurationGenerateurMotsRepository {
    private final SpringDataConfigurationGenerateurMotsRepository repository;
    public JpaConfigurationGenerateurMotsRepository(SpringDataConfigurationGenerateurMotsRepository repository) { this.repository = repository; }
    public Optional<String> lireUrl() { return repository.findById(1).map(ConfigurationGenerateurMotsEntity::getUrl); }
    public void enregistrerUrl(String url) { repository.save(new ConfigurationGenerateurMotsEntity(url)); }
}
