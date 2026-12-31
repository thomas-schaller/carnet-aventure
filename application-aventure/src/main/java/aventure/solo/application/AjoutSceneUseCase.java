package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Scene;
import aventure.solo.model.PassageNarratif;import aventure.solo.port.AventureRepository;import java.util.UUID;

public class AjoutSceneUseCase {
    private final AventureRepository aventureRepository;

    public AjoutSceneUseCase(AventureRepository aventure) {
    this.aventureRepository = aventure;
}

    public void execute(UUID aventureId,Scene scene)
    {
        Aventure aventure = aventureRepository.findById(aventureId)
                .orElseThrow(() -> new RuntimeException("Aventure non trouvée"));
        scene.setPassages(PassageNarratif.preparer(scene.getPassages(), aventure.getPersonnages(), java.util.List.of()));
        aventure.creerScene(scene);
        aventureRepository.save(aventure);
    }
}
