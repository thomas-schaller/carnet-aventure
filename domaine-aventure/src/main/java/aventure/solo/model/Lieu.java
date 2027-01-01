package aventure.solo.model;

import java.util.List;
import java.util.UUID;

public record Lieu(UUID id, UUID universId, UUID parentId, String nom, String type, List<BlocPresentation> blocs) {
    public Lieu {
        if (id == null || universId == null)
            throw new IllegalArgumentException("Le lieu doit appartenir à un univers.");
        if (id.equals(parentId))
            throw new IllegalArgumentException("Un lieu ne peut pas être son propre parent.");
        if (nom == null || nom.isBlank() || nom.strip().length() > 255)
            throw new IllegalArgumentException("Le nom du lieu doit contenir entre 1 et 255 caractères.");
        nom = nom.strip();
        type = type == null || type.isBlank() ? null : type.strip();
        if (type != null && type.length() > 255)
            throw new IllegalArgumentException("Le type du lieu doit contenir au maximum 255 caractères.");
        blocs = BlocPresentation.validerDocument(blocs);
    }

    public Lieu modifier(UUID parentId, String nom, String type, List<BlocPresentation> blocs) {
        return new Lieu(id, universId, parentId, nom, type, blocs);
    }

    public record Resume(UUID id, UUID parentId, String nom, String type) { }
}
