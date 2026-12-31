package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.port.AventureRepository;

import java.util.UUID;

public class CreerAventureUseCase {

    private final AventureRepository aventureRepository;

    private final GererUniversUseCase univers;

    public CreerAventureUseCase(AventureRepository aventureRepository, GererUniversUseCase univers) {
        this.aventureRepository = aventureRepository;
        this.univers = univers;
    }

    public UUID execute(Aventure aventure)
    {
        if (aventure.getSystemeJeu() == null) throw new IllegalArgumentException("Le système de jeu de l’aventure est obligatoire.");
        univers.validerNouvelleAssociation(aventure.getUniversId());
        aventure.validerFiches();
        return aventureRepository.save(aventure);
    }
}
