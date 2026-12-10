package aventure.solo.application;

import aventure.solo.port.AventureRepository;
import aventure.solo.value.StatutIntrigue;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierObjectifUseCase {
    private final AventureRepository repository;

    public ModifierObjectifUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, UUID objectifId, String description, StatutIntrigue statut) {
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure non trouvée"));
        aventure.modifierObjectif(objectifId, description, statut);
        repository.save(aventure);
    }
}
