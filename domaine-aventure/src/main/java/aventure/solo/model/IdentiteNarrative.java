package aventure.solo.model;

import java.util.List;
import java.util.UUID;

/** Identité de référence partagée, sans continuité d'aventure ni règles de jeu. */
public record IdentiteNarrative(UUID id, UUID universId, String nom, String portrait,
                                List<BlocPresentation> description, List<BlocPresentation> biographie) {
    public IdentiteNarrative {
        if (id == null || universId == null)
            throw new IllegalArgumentException("L'identité doit appartenir à un univers.");
        if (nom == null || nom.isBlank() || nom.strip().length() > 255)
            throw new IllegalArgumentException("Le nom doit contenir entre 1 et 255 caractères.");
        nom = nom.strip();
        Groupe.validerImage(portrait);
        description = BlocPresentation.validerDocument(description);
        biographie = BlocPresentation.validerDocument(biographie);
    }

    public IdentiteNarrative modifier(String nom, String portrait, List<BlocPresentation> description,
                                     List<BlocPresentation> biographie) {
        return new IdentiteNarrative(id, universId, nom, portrait, description, biographie);
    }

    public record Resume(UUID id, String nom) { }
}
