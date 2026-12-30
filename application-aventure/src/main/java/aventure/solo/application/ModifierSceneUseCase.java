package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Scene;
import aventure.solo.model.PassageNarratif;
import aventure.solo.port.AventureRepository;
import java.util.NoSuchElementException;
import java.util.UUID;

public class ModifierSceneUseCase {
    private final AventureRepository aventureRepository;

    public ModifierSceneUseCase(AventureRepository aventureRepository) {
        this.aventureRepository = aventureRepository;
    }

    public void execute(UUID aventureId, UUID sceneId, Scene modification) {
        Aventure aventure = aventureRepository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure non trouvée"));
        Scene scene = aventure.getScenes().stream()
                .filter(s -> sceneId.equals(s.getId()))
                .findFirst()
                .orElseThrow(() -> new NoSuchElementException("Scène non trouvée"));
        modification.setMaitrise(scene.getMaitrise());
        if (scene.getMaitrise() != null && scene.getChaosAvant() != null && scene.getChaosApres() != null) {
            modification.setBilan(scene.getMaitrise(), scene.getChaosAvant(), scene.getChaosApres());
        }
        modification.setPassages(PassageNarratif.preparer(modification.getPassages(), aventure.getPersonnages(), scene.getPassages()));
        modification.setId(sceneId);
        modification.setNumeroScene(scene.getNumeroScene());
        aventure.getScenes().set(aventure.getScenes().indexOf(scene), modification);
        aventureRepository.save(aventure);
    }
}
