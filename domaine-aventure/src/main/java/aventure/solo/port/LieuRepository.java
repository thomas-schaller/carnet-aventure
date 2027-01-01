package aventure.solo.port;

import aventure.solo.model.Lieu;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LieuRepository {
    List<Lieu.Resume> lister(UUID universId);
    Optional<Lieu> trouver(UUID universId, UUID id);
    Lieu sauver(Lieu lieu);
    void retirer(UUID universId, UUID id);
}
