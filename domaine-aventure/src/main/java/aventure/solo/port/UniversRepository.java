package aventure.solo.port;

import aventure.solo.model.Univers;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UniversRepository {
    List<Univers> list();
    Optional<Univers> findById(UUID id);
    Univers save(Univers univers);
}
