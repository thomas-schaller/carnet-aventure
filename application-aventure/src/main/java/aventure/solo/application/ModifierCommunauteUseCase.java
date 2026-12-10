package aventure.solo.application;

import aventure.solo.model.Communaute;
import aventure.solo.port.AventureRepository;
import java.util.*;

public class ModifierCommunauteUseCase {
    private final AventureRepository repository;
    public ModifierCommunauteUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, UUID communauteId, Communaute modification, UUID dirigeantId, List<UUID> notablesIds) {
        var aventure = repository.findById(aventureId).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierCommunaute(communauteId, modification, dirigeantId, notablesIds);
        repository.save(aventure);
    }
}
