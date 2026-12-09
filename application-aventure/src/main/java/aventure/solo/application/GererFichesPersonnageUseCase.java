package aventure.solo.application;

import aventure.solo.model.FichePersonnage;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import java.util.NoSuchElementException;
import java.util.UUID;

public class GererFichesPersonnageUseCase {
    private final AventureRepository repository;

    public GererFichesPersonnageUseCase(AventureRepository repository) { this.repository = repository; }

    public void modifierFiche(UUID aventureId, UUID personnageId, FichePersonnage fiche) {
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierFiche(personnageId, fiche);
        aventure.validerFiches();
        repository.save(aventure);
    }

    public void modifierSysteme(UUID aventureId, SystemeJeu systemeJeu) {
        if (systemeJeu == null) throw new IllegalArgumentException("Le système de jeu est obligatoire.");
        var aventure = repository.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.setSystemeJeu(systemeJeu);
        repository.save(aventure);
    }
}
