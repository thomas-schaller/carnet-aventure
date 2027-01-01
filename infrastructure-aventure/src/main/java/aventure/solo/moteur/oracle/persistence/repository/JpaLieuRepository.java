package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.model.Lieu;
import aventure.solo.port.LieuRepository;
import aventure.solo.moteur.oracle.persistence.entity.LieuEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
@Transactional
public class JpaLieuRepository implements LieuRepository {
    private final SpringDataLieuRepository lieux;

    public JpaLieuRepository(SpringDataLieuRepository lieux) {
        this.lieux = lieux;
    }

    @Override
    public List<Lieu.Resume> lister(UUID universId) {
        return lieux.findAllByUniversId(universId).stream()
                .map(l -> new Lieu.Resume(l.getId(), l.getParentId(), l.getNom(), l.getType()))
                .sorted(Comparator.comparing(Lieu.Resume::nom, String.CASE_INSENSITIVE_ORDER).thenComparing(Lieu.Resume::id))
                .toList();
    }

    @Override
    public Optional<Lieu> trouver(UUID universId, UUID id) {
        return lieux.findByUniversIdAndId(universId, id).map(LieuEntity::toDomain);
    }

    @Override
    public Lieu sauver(Lieu lieu) {
        return lieux.save(new LieuEntity(lieu)).toDomain();
    }

    @Override
    public void retirer(UUID universId, UUID id) {
        lieux.findByUniversIdAndId(universId, id).ifPresent(lieux::delete);
    }
}
