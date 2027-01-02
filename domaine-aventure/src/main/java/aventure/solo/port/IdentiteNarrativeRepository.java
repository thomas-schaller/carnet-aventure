package aventure.solo.port;

import aventure.solo.model.IdentiteNarrative;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IdentiteNarrativeRepository {
    List<IdentiteNarrative.Resume> lister(UUID universId);
    Optional<IdentiteNarrative> trouver(UUID universId, UUID id);
    IdentiteNarrative sauver(IdentiteNarrative identite);
    void retirer(UUID universId, UUID id);
}
