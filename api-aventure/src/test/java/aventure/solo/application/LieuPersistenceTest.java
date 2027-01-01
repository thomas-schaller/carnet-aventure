package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.LieuEntity;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class LieuPersistenceTest {
    @Test void persisteHierarchieEtBlocsOrdonnesPuisRetireUneFeuille() {
        var configuration = new Configuration().addAnnotatedClass(LieuEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:lieux-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var univers = UUID.randomUUID();
            var racine = new Lieu(UUID.randomUUID(), univers, null, "Région", null, List.of());
            var texte = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Ville</p>", null);
            var image = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "Carte", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
            var enfant = new Lieu(UUID.randomUUID(), univers, racine.id(), "Ville", "Cité", List.of(image, texte));
            factory.inTransaction(session -> {
                session.persist(new LieuEntity(racine));
                session.persist(new LieuEntity(enfant));
            });
            factory.inTransaction(session -> {
                assertEquals(racine, session.find(LieuEntity.class, racine.id()).toDomain());
                assertEquals(enfant, session.find(LieuEntity.class, enfant.id()).toDomain());
            });
            var modifie = enfant.modifier(null, "Ville", null, List.of(texte, image));
            factory.inTransaction(session -> session.merge(new LieuEntity(modifie)));
            factory.inTransaction(session -> {
                var entity = session.find(LieuEntity.class, enfant.id());
                assertEquals(modifie, entity.toDomain());
                session.remove(entity);
            });
            factory.inTransaction(session -> {
                assertNull(session.find(LieuEntity.class, enfant.id()));
                assertEquals(racine, session.find(LieuEntity.class, racine.id()).toDomain());
            });
        }
    }
}
