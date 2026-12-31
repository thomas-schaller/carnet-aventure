package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.*;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class EncyclopediePersistenceTest {
    @Test void persisteCategoriesEtBlocsOrdonnesSansModifierLUnivers() {
        var configuration = new Configuration().addAnnotatedClass(UniversEntity.class)
                .addAnnotatedClass(CategorieEncyclopediqueEntity.class).addAnnotatedClass(ArticleEncyclopediqueEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:encyclopedie-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var univers = new Univers(UUID.randomUUID(), "Monde", "Description historique", false);
            var cat = new CategorieEncyclopedique(UUID.randomUUID(), univers.id(), "Histoire");
            var texte = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Histoire</p>", null);
            var image = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "Carte", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
            var article = new ArticleEncyclopedique(UUID.randomUUID(), univers.id(), cat.id(), "Origines", List.of(image, texte));
            factory.inTransaction(session -> {
                session.persist(new UniversEntity(univers));
                session.persist(new CategorieEncyclopediqueEntity(cat));
                session.persist(new ArticleEncyclopediqueEntity(article));
            });
            factory.inTransaction(session -> {
                assertEquals(cat, session.find(CategorieEncyclopediqueEntity.class, cat.id()).toDomain());
                assertEquals(article, session.find(ArticleEncyclopediqueEntity.class, article.id()).toDomain());
                assertEquals(univers, session.find(UniversEntity.class, univers.id()).toDomain());
            });
            var modifie = article.modifier(cat.id(), "Chronologie", List.of(texte, image));
            factory.inTransaction(session -> session.merge(new ArticleEncyclopediqueEntity(modifie)));
            factory.inTransaction(session -> assertEquals(modifie, session.find(ArticleEncyclopediqueEntity.class, article.id()).toDomain()));
        }
    }
}
