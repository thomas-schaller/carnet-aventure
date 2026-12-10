package aventure.solo.application;

import aventure.solo.model.Communaute;
import aventure.solo.port.AventureRepository;
import java.util.NoSuchElementException;
import java.util.UUID;

public class AjoutCommunauteUseCase {
    private final AventureRepository repository;

    public AjoutCommunauteUseCase(AventureRepository repository) { this.repository = repository; }

    public void execute(UUID aventureId, Communaute communaute) {
        communaute.valider();
        communaute.setId(null);
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.ajouterGroupe(communaute);
        repository.save(aventure);
    }
}
