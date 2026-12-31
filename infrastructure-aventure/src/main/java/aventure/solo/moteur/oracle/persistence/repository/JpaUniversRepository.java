package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.model.Univers;
import aventure.solo.port.UniversRepository;
import aventure.solo.moteur.oracle.persistence.entity.UniversEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
@Transactional
public class JpaUniversRepository implements UniversRepository {
    private final SpringDataUniversRepository repository;

    public JpaUniversRepository(SpringDataUniversRepository repository) { this.repository = repository; }

    @Override public List<Univers> list() {
        return repository.findAll().stream().map(UniversEntity::toDomain)
                .sorted(Comparator.comparing(Univers::nom, String.CASE_INSENSITIVE_ORDER).thenComparing(Univers::id)).toList();
    }

    @Override public Optional<Univers> findById(UUID id) {
        return repository.findById(id).map(UniversEntity::toDomain);
    }

    @Override public Univers save(Univers univers) {
        return repository.save(new UniversEntity(univers)).toDomain();
    }
}
