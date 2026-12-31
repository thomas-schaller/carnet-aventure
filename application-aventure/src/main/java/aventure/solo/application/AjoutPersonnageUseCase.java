package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Personnage;
import aventure.solo.port.AventureRepository;

import java.util.UUID;

public class AjoutPersonnageUseCase {
     private final AventureRepository aventureRepository;

    public AjoutPersonnageUseCase(AventureRepository aventureRepository) {
        this.aventureRepository = aventureRepository;
    }

    public UUID execute(UUID aventureId, Personnage personnage)
    {
        Aventure aventure = aventureRepository.findById(aventureId)
                .orElseThrow(() -> new RuntimeException("Aventure non trouvée"));
        personnage.setId(null);
        aventure.ajouterGroupe(personnage);
        aventureRepository.save(aventure);
        return personnage.getId();
    }

}
