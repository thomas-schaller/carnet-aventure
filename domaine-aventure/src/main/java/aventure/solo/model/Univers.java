package aventure.solo.model;

import java.util.Objects;
import java.util.UUID;

/** Référentiel narratif indépendant des systèmes et des aventures. */
public record Univers(UUID id, String nom, String description, boolean archive) {
    public Univers {
        Objects.requireNonNull(id, "Identifiant obligatoire");
        if (nom == null || nom.isBlank() || nom.strip().length() > 255) {
            throw new IllegalArgumentException("Le nom de l’univers doit contenir entre 1 et 255 caractères.");
        }
        nom = nom.strip();
        description = description == null ? "" : description;
        if (description.length() > 10000) {
            throw new IllegalArgumentException("La description dépasse 10 000 caractères.");
        }
    }

    public Univers modifier(String nom, String description) {
        return new Univers(id, nom, description, archive);
    }

    public Univers archiver(boolean archive) {
        return new Univers(id, nom, description, archive);
    }
}
