package aventure.solo.application;

import aventure.solo.port.AventureRepository;
import java.util.*;

public class ModifierInformationsPersonnageUseCase {
    public enum Operation { DESCRIPTION, HISTORIQUE, INVENTAIRE, NOM, COULEUR }
    private final AventureRepository repository;
    public ModifierInformationsPersonnageUseCase(AventureRepository repository) { this.repository = repository; }
    public void execute(UUID aventureId, UUID personnageId, Operation operation, String texte) {
        if (texte == null || texte.length() > 2000 || ((operation == Operation.HISTORIQUE || operation == Operation.INVENTAIRE) && texte.isBlank())) {
            throw new IllegalArgumentException("Le texte est limité à 2 000 caractères et ne doit pas être vide pour un ajout.");
        }
        var aventure = repository.findById(aventureId).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        aventure.modifierInformationsPersonnage(personnageId, operation.name(), texte.trim());
        repository.save(aventure);
    }
}
