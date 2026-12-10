package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.port.AventureRepository;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierPonderationUseCase {
    private final AventureRepository repository;

    public ModifierPonderationUseCase(AventureRepository repository) { this.repository = repository; }

    private Aventure trouver(UUID id) {
        return repository.findById(id).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
    }

    public void personnage(UUID aventureId, UUID personnageId, int ponderation) {
        var aventure = trouver(aventureId);
        aventure.modifierPonderationPersonnage(personnageId, ponderation);
        repository.save(aventure);
    }

    public void communaute(UUID aventureId, UUID communauteId, int ponderation) {
        var aventure = trouver(aventureId);
        aventure.modifierPonderationCommunaute(communauteId, ponderation);
        repository.save(aventure);
    }

    public void intrigue(UUID aventureId, UUID intrigueId, int ponderation) {
        var aventure = trouver(aventureId);
        aventure.modifierPonderationIntrigue(intrigueId, ponderation);
        repository.save(aventure);
    }
}
