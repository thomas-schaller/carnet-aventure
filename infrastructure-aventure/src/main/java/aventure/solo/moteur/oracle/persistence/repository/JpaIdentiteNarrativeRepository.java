package aventure.solo.moteur.oracle.persistence.repository;

import aventure.solo.model.IdentiteNarrative;
import aventure.solo.port.IdentiteNarrativeRepository;
import aventure.solo.moteur.oracle.persistence.entity.IdentiteNarrativeEntity;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
@Transactional
public class JpaIdentiteNarrativeRepository implements IdentiteNarrativeRepository {
    private final SpringDataIdentiteNarrativeRepository personnages;

    public JpaIdentiteNarrativeRepository(SpringDataIdentiteNarrativeRepository personnages) {
        this.personnages = personnages;
    }

    @Override
    public List<IdentiteNarrative.Resume> lister(UUID universId) {
        return personnages.findAllByUniversId(universId).stream()
                .map(p -> new IdentiteNarrative.Resume(p.getId(), p.getNom()))
                .sorted(Comparator.comparing(IdentiteNarrative.Resume::nom, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(IdentiteNarrative.Resume::id))
                .toList();
    }

    @Override
    public Optional<IdentiteNarrative> trouver(UUID universId, UUID id) {
        return personnages.findByUniversIdAndId(universId, id).map(IdentiteNarrativeEntity::toDomain);
    }

    @Override
    public IdentiteNarrative sauver(IdentiteNarrative identite) {
        return personnages.save(new IdentiteNarrativeEntity(identite)).toDomain();
    }

    @Override
    public void retirer(UUID universId, UUID id) {
        personnages.findByUniversIdAndId(universId, id).ifPresent(personnages::delete);
    }
}
