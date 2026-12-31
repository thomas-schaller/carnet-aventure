package aventure.solo.model;

import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class EncyclopedieTest {
    @Test void valideLesIdentitesEtLeContenuOrdonné() {
        var univers = UUID.randomUUID();
        var categorie = new CategorieEncyclopedique(UUID.randomUUID(), univers, " Histoire ");
        assertEquals("Histoire", categorie.nom());
        assertThrows(IllegalArgumentException.class, () -> categorie.renommer(" "));
        var bloc = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Histoire</p>", null);
        var article = new ArticleEncyclopedique(UUID.randomUUID(), univers, categorie.id(), " Origines ", List.of(bloc));
        assertEquals("Origines", article.titre());
        assertEquals(List.of(bloc), article.blocs());
        assertThrows(IllegalArgumentException.class, () -> article.modifier(categorie.id(), " ", List.of()));
        assertThrows(IllegalArgumentException.class, () -> article.modifier(categorie.id(), "Histoire", List.of(bloc, bloc)));
        var autre = UUID.randomUUID();
        var modifie = article.modifier(autre, "Nouveau titre", List.of());
        assertEquals(article.id(), modifie.id());
        assertEquals(univers, modifie.universId());
        assertEquals(autre, modifie.categorieId());
    }
}
