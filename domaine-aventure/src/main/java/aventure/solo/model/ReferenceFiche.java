package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import java.util.UUID;

/** Identité de la création/fiche dans son service d'origine, distincte du personnage narratif. */
public record ReferenceFiche(UUID id, SystemeJeu systemeJeu, String urlService) {
    public ReferenceFiche {
        if (id == null || systemeJeu == null || urlService == null || urlService.isBlank())
            throw new IllegalArgumentException("La référence de fiche est incomplète.");
    }
}
