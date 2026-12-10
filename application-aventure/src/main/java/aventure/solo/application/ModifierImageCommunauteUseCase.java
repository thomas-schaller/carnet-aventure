package aventure.solo.application;

import aventure.solo.port.AventureRepository;
import aventure.solo.value.CadrageImage;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierImageCommunauteUseCase {
    private final AventureRepository repository;

    public ModifierImageCommunauteUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, UUID communauteId, String image, CadrageImage cadrage) {
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierImageCommunaute(communauteId, image, cadrage);
        repository.save(aventure);
    }
}
