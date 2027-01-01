package aventure.solo.dto;

import aventure.solo.model.ReferenceFiche;
import java.util.UUID;

public record ReferenceFicheDTO(UUID id, String systemeJeu, String urlService) {
    public static ReferenceFicheDTO from(ReferenceFiche reference) {
        return reference == null ? null : new ReferenceFicheDTO(reference.id(), reference.systemeJeu().id(), reference.urlService());
    }
}
