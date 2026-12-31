package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.port.*;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class GererEncyclopedieUseCaseTest {
    private final UniversRepository univers = mock(UniversRepository.class);
    private final EncyclopedieRepository repo = mock(EncyclopedieRepository.class);
    private final GererEncyclopedieUseCase useCase = new GererEncyclopedieUseCase(univers, repo);

    @Test void refuseUneCategorieOuUnArticleDUnAutreUnivers() {
        var u = UUID.randomUUID(); var autre = UUID.randomUUID(); var cat = UUID.randomUUID(); var id = UUID.randomUUID();
        when(univers.findById(u)).thenReturn(Optional.of(new Univers(u, "Monde", "", false)));
        when(repo.trouverCategorie(u, cat)).thenReturn(Optional.empty());
        when(repo.trouverArticle(u, id)).thenReturn(Optional.empty());
        assertThrows(NoSuchElementException.class, () -> useCase.creerArticle(u, cat, "Origines", List.of()));
        assertThrows(NoSuchElementException.class, () -> useCase.modifierArticle(u, id, cat, "Origines", List.of()));
        assertThrows(NoSuchElementException.class, () -> useCase.consulterArticle(u, id));
        verify(repo, never()).sauverArticle(any());
        assertThrows(NoSuchElementException.class, () -> useCase.listerCategories(autre));
    }

    @Test void permetLaCreationEtLeDeplacementSansChangerLUnivers() {
        var u = UUID.randomUUID(); var cat = UUID.randomUUID(); var cat2 = UUID.randomUUID();
        when(univers.findById(u)).thenReturn(Optional.of(new Univers(u, "Monde", "", false)));
        when(repo.trouverCategorie(u, cat)).thenReturn(Optional.of(new CategorieEncyclopedique(cat, u, "Histoire")));
        when(repo.trouverCategorie(u, cat2)).thenReturn(Optional.of(new CategorieEncyclopedique(cat2, u, "Peuples")));
        when(repo.sauverArticle(any())).thenAnswer(call -> call.getArgument(0));
        var article = useCase.creerArticle(u, cat, "Origines", List.of());
        when(repo.trouverArticle(u, article.id())).thenReturn(Optional.of(article));
        var modifie = useCase.modifierArticle(u, article.id(), cat2, "Origines", List.of());
        assertEquals(article.id(), modifie.id());
        assertEquals(u, modifie.universId());
        assertEquals(cat2, modifie.categorieId());
    }
}
