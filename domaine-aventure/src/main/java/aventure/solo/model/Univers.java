package aventure.solo.model;

import java.util.Objects;
import java.util.List;
import java.util.UUID;

/** Référentiel narratif indépendant des systèmes et des aventures. */
public record Univers(UUID id, String nom, String description, boolean archive, List<BlocPresentation> presentation) {
    public Univers(UUID id, String nom, String description, boolean archive) {
        this(id, nom, description, archive, List.of());
    }
    public Univers {
        Objects.requireNonNull(id, "Identifiant obligatoire");
        if (nom == null || nom.isBlank() || nom.strip().length() > 255) {
            throw new IllegalArgumentException("Le nom de l’univers doit contenir entre 1 et 255 caractères.");
        }
        nom = nom.strip();
        description = description == null ? "" : description;
        if (presentation == null || presentation.size() > 100 || presentation.stream().anyMatch(Objects::isNull)
                || presentation.stream().map(BlocPresentation::id).distinct().count() != presentation.size()) {
            throw new IllegalArgumentException("La présentation doit contenir au maximum 100 blocs distincts.");
        }
        if (presentation.stream().mapToLong(b -> (long) b.texte().length() + (b.image() == null ? 0 : b.image().length())).sum() > 10_000_000) {
            throw new IllegalArgumentException("La présentation dépasse la taille maximale de 10 millions de caractères.");
        }
        presentation = List.copyOf(presentation);
        if (description.length() > 10000) {
            throw new IllegalArgumentException("La description dépasse 10 000 caractères.");
        }
    }

    public Univers modifier(String nom, String description) {
        return new Univers(id, nom, description, archive, presentation);
    }

    public Univers modifierPresentation(List<BlocPresentation> blocs) {
        return new Univers(id, nom, description, archive, blocs);
    }

    public Univers archiver(boolean archive) {
        return new Univers(id, nom, description, archive, presentation);
    }
}
