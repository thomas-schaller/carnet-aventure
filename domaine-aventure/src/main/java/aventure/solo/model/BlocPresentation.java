package aventure.solo.model;

import java.util.UUID;

/** Un bloc documentaire, sans lien avec les personnages d'une aventure. */
public record BlocPresentation(UUID id, Type type, String texte, String image) {
    public enum Type { TEXTE, IMAGE }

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
