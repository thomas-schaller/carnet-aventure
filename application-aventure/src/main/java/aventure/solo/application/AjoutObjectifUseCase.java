package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Intrigue;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.StatutIntrigue;

import java.util.UUID;

public class AjoutObjectifUseCase {
     private final AventureRepository aventureRepository;

    public AjoutObjectifUseCase(AventureRepository aventureRepository) {
        this.aventureRepository = aventureRepository;
    }

    public void execute(UUID aventureId, Intrigue intrigue)
    {
        if (intrigue == null) throw new IllegalArgumentException("L’intrigue est obligatoire.");
        intrigue.setStatut(StatutIntrigue.ACTIVE);
        intrigue.valider();
        intrigue.setId(null);
        Aventure aventure = aventureRepository.findById(aventureId)
                .orElseThrow(() -> new java.util.NoSuchElementException("Aventure non trouvée"));
        aventure.ajouterObjectif(intrigue);
        aventureRepository.save(aventure);
    }

}
