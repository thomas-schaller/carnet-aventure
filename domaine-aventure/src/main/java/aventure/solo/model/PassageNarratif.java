package aventure.solo.model;

import java.util.*;

/** Le nom est un instantané ; le portrait et la couleur restent ceux du personnage référencé. */
public record PassageNarratif(UUID id, Type type, String texte, UUID personnageId, String nom, String image, Boolean texteLibre, Boolean texteRiche) {
    public PassageNarratif(UUID id, Type type, String texte, UUID personnageId, String nom, String image, Boolean texteLibre) {
        this(id, type, texte, personnageId, nom, image, texteLibre, false);
    }
    public PassageNarratif(UUID id, Type type, String texte, UUID personnageId, String nom, String image) {
        this(id, type, texte, personnageId, nom, image, false);
    }
    public enum Type { DIALOGUE, DESCRIPTION }

    public PassageNarratif {
        texteLibre = Boolean.TRUE.equals(texteLibre);
        texteRiche = texteLibre && type == Type.DESCRIPTION && Boolean.TRUE.equals(texteRiche);
        if (id == null || type == null || texte == null || texte.isBlank() || texte.length() > (texteRiche ? 1000000 : 20000))
            throw new IllegalArgumentException("Un passage identifié et un texte sont obligatoires (20 000 caractères, ou un million pour un résumé riche).");
        texte = texte.trim();
        if (type == Type.DIALOGUE) {
            texteLibre = false;
            if (personnageId == null) throw new IllegalArgumentException("Choisissez le personnage qui parle.");
            if (image != null) throw new IllegalArgumentException("Le portrait du dialogue provient du personnage.");
        } else {
            personnageId = null; nom = null;
            Groupe.validerImage(image);
        }
    }

    public PassageNarratif identifier(List<Personnage> personnages, List<PassageNarratif> precedents) {
        if (type != Type.DIALOGUE) return this;
        var precedent = precedents.stream().filter(p -> p.id().equals(id) && p.type() == type
                && Objects.equals(p.personnageId(), personnageId)).findFirst();
        // Rééditer le texte d’un dialogue ne révèle pas rétroactivement l’identité de son locuteur.
        if (precedent.isPresent()) return new PassageNarratif(id, type, texte, personnageId, precedent.get().nom(), null);
        var personnage = personnages.stream().filter(p -> personnageId.equals(p.getId())).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Choisissez un personnage de cette aventure."));
        return new PassageNarratif(id, type, texte, personnageId, personnage.getNom(), null);
    }

    public static List<PassageNarratif> preparer(List<PassageNarratif> passages, List<Personnage> personnages,
                                               List<PassageNarratif> precedents) {
        if (passages.stream().anyMatch(Objects::isNull)
                || passages.stream().map(PassageNarratif::id).distinct().count() != passages.size())
            throw new IllegalArgumentException("Les passages de la scène doivent être identifiés et distincts.");
        return passages.stream().map(p -> p.identifier(personnages, precedents)).toList();
    }
}
