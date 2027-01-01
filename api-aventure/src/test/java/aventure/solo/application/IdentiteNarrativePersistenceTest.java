package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.IdentiteNarrativeEntity;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class IdentiteNarrativePersistenceTest {
    private static final String IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";

    @Test void conservePortraitEtOrdreDesDeuxDocuments() {
        var config = new Configuration().addAnnotatedClass(IdentiteNarrativeEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:identites-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = config.buildSessionFactory()) {
            var u = UUID.randomUUID();
            var texte = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.TEXTE, "<p>Alia</p>", null);
            var image = new BlocPresentation(UUID.randomUUID(), BlocPresentation.Type.IMAGE, "Portrait", IMAGE);
            var p = new IdentiteNarrative(UUID.randomUUID(), u, "Alia", IMAGE, List.of(texte, image), List.of(image, texte));
            var autre = new IdentiteNarrative(UUID.randomUUID(), UUID.randomUUID(), "Alia", null, List.of(), List.of());
            factory.inTransaction(s -> { s.persist(new IdentiteNarrativeEntity(p)); s.persist(new IdentiteNarrativeEntity(autre)); });
            factory.inTransaction(s -> assertEquals(p, s.find(IdentiteNarrativeEntity.class, p.id()).toDomain()));
            var modifie = p.modifier("Alia II", null, List.of(image, texte), List.of());
            factory.inTransaction(s -> s.merge(new IdentiteNarrativeEntity(modifie)));
            factory.inTransaction(s -> {
                var entity = s.find(IdentiteNarrativeEntity.class, p.id());
                assertEquals(modifie, entity.toDomain());
                s.remove(entity);
            });
            factory.inTransaction(s -> {
                assertNull(s.find(IdentiteNarrativeEntity.class, p.id()));
                assertEquals(autre, s.find(IdentiteNarrativeEntity.class, autre.id()).toDomain());
            });
        }
    }
}
