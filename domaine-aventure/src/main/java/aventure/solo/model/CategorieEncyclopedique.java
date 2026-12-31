package aventure.solo.model;

import java.util.UUID;

public record CategorieEncyclopedique(UUID id, UUID universId, String nom) {
    public CategorieEncyclopedique {
        if (id == null || universId == null) throw new IllegalArgumentException("La catégorie doit appartenir à un univers.");
        if (nom == null || nom.isBlank() || nom.strip().length() > 255)
            throw new IllegalArgumentException("Le nom de la catégorie doit contenir entre 1 et 255 caractères.");
        nom = nom.strip();
    }

    public CategorieEncyclopedique renommer(String nom) {
        return new CategorieEncyclopedique(id, universId, nom);
    }
}
