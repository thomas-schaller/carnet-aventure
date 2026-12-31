package aventure.solo.model;

import java.util.List;
import java.util.UUID;

public record ArticleEncyclopedique(UUID id, UUID universId, UUID categorieId, String titre, List<BlocPresentation> blocs) {
    public ArticleEncyclopedique {
        if (id == null || universId == null || categorieId == null)
            throw new IllegalArgumentException("L’article doit appartenir à une catégorie d’un univers.");
        if (titre == null || titre.isBlank() || titre.strip().length() > 255)
            throw new IllegalArgumentException("Le titre de l’article doit contenir entre 1 et 255 caractères.");
        titre = titre.strip();
        blocs = BlocPresentation.validerDocument(blocs);
    }

    public ArticleEncyclopedique modifier(UUID categorieId, String titre, List<BlocPresentation> blocs) {
        return new ArticleEncyclopedique(id, universId, categorieId, titre, blocs);
    }

    public record Resume(UUID id, UUID categorieId, String titre) { }
}
