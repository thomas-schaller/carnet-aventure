package aventure.solo.application;

import aventure.solo.port.AventureRepository;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierTypePersonnageUseCase {
    private final AventureRepository repository;

    public ModifierTypePersonnageUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, UUID personnageId, boolean estJoueur) {
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierTypePersonnage(personnageId, estJoueur);
        repository.save(aventure);
    }
}
