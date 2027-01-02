package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.IdentiteNarrativeEntity;
import aventure.solo.moteur.oracle.persistence.repository.JpaIdentiteNarrativeRepository;
import aventure.solo.moteur.oracle.persistence.repository.SpringDataIdentiteNarrativeRepository;
import org.springframework.data.jpa.repository.support.JpaRepositoryFactory;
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

    @Test void adapteLesRequetesEtLaSuppressionAuSeulUnivers() {
        var config = new Configuration().addAnnotatedClass(IdentiteNarrativeEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:identites-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = config.buildSessionFactory()) {
            var u = UUID.randomUUID();
            var autreUnivers = UUID.randomUUID();
            var a = new IdentiteNarrative(UUID.randomUUID(), u, "Alia", null, List.of(), List.of());
            var b = new IdentiteNarrative(UUID.randomUUID(), u, "Borin", null, List.of(), List.of());
            var c = new IdentiteNarrative(UUID.randomUUID(), autreUnivers, "Alia", null, List.of(), List.of());
            factory.inTransaction(s -> {
                var repository = new JpaIdentiteNarrativeRepository(new JpaRepositoryFactory(s)
                        .getRepository(SpringDataIdentiteNarrativeRepository.class));
                repository.sauver(b);
                repository.sauver(a);
                repository.sauver(c);
                assertEquals(List.of(new IdentiteNarrative.Resume(a.id(), "Alia"),
                        new IdentiteNarrative.Resume(b.id(), "Borin")), repository.lister(u));
                assertTrue(repository.trouver(u, c.id()).isEmpty());
                repository.retirer(u, c.id());
                assertEquals(c, repository.trouver(autreUnivers, c.id()).orElseThrow());
                repository.retirer(u, a.id());
                assertTrue(repository.trouver(u, a.id()).isEmpty());
                assertEquals(b, repository.trouver(u, b.id()).orElseThrow());
            });
        }
    }
}
