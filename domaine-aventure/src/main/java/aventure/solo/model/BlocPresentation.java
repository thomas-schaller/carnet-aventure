package aventure.solo.model;

import java.util.UUID;
import java.util.List;
import java.util.Objects;

/** Un bloc documentaire, sans lien avec les personnages d'une aventure. */
public record BlocPresentation(UUID id, Type type, String texte, String image) {
    public enum Type { TEXTE, IMAGE }

    public static List<BlocPresentation> validerDocument(List<BlocPresentation> blocs) {
        if (blocs == null || blocs.size() > 100 || blocs.stream().anyMatch(Objects::isNull)
                || blocs.stream().map(BlocPresentation::id).distinct().count() != blocs.size())
            throw new IllegalArgumentException("Le document doit contenir au maximum 100 blocs distincts.");
        if (blocs.stream().mapToLong(b -> (long) b.texte().length() + (b.image() == null ? 0 : b.image().length())).sum() > 10_000_000)
            throw new IllegalArgumentException("Le document dépasse la taille maximale de 10 millions de caractères.");
        return List.copyOf(blocs);
    }

    public BlocPresentation {
        if (id == null || type == null) throw new IllegalArgumentException("Un bloc identifié est obligatoire.");
        texte = texte == null ? "" : texte;
        if (type == Type.TEXTE) {
            if (texte.isBlank() || texte.length() > 1_000_000 || image != null)
                throw new IllegalArgumentException("Un texte riche de 1 000 000 caractères maximum est obligatoire.");
        } else {
            if (image == null || texte.length() > 10_000)
                throw new IllegalArgumentException("Une image et une légende de 10 000 caractères maximum sont attendues.");
            Groupe.validerImage(image);
        }
    }
}
