package aventure.solo.application;

import aventure.solo.port.AventureRepository;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierImagePersonnageUseCase {
    private final AventureRepository repository;

    public ModifierImagePersonnageUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, UUID personnageId, String image) {
        execute(aventureId, personnageId, image, null);
    }

    public void execute(UUID aventureId, UUID personnageId, String image, aventure.solo.value.CadrageImage cadrage) {
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierImagePersonnage(personnageId, image, cadrage);
        repository.save(aventure);
    }
}
