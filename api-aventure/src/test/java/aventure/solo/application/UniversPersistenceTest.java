package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Univers;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class UniversPersistenceTest {
    @Test void persisteLesBlocsDansLeurOrdreEtConserveLaDescription() {
        var configuration = new Configuration().addAnnotatedClass(UniversEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:univers-blocs-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var texte = new aventure.solo.model.BlocPresentation(UUID.randomUUID(), aventure.solo.model.BlocPresentation.Type.TEXTE, "<p>Histoire</p>", null);
            var image = new aventure.solo.model.BlocPresentation(UUID.randomUUID(), aventure.solo.model.BlocPresentation.Type.IMAGE, "", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
            var univers = new Univers(UUID.randomUUID(), "Monde", "Description existante", false)
                    .modifierPresentation(java.util.List.of(image, texte));
            factory.inTransaction(session -> session.persist(new UniversEntity(univers)));
            factory.inTransaction(session -> assertEquals(univers, session.find(UniversEntity.class, univers.id()).toDomain()));
            var modifie = univers.modifierPresentation(java.util.List.of(texte, image));
            factory.inTransaction(session -> session.merge(new UniversEntity(modifie)));
            factory.inTransaction(session -> assertEquals(modifie, session.find(UniversEntity.class, univers.id()).toDomain()));
        }
    }

    @Test void conserveLaReferenceFacultativeSansCouplerLesAgregats() {
        var configuration = new Configuration()
                .addAnnotatedClass(UniversEntity.class)
                .addAnnotatedClass(EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:univers-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var univers = new Univers(UUID.randomUUID(), "Monde", "Description", false);
            var avec = new Aventure("Voyage", 5);
            avec.setUniversId(univers.id());
            var entity = AventureMapper.toEntity(avec);
            var sans = AventureMapper.toEntity(new Aventure("Autre voyage", 5));
            factory.inTransaction(session -> {
                session.persist(new UniversEntity(univers));
                session.persist(entity);
                session.persist(sans);
            });
            factory.inTransaction(session -> {
                assertEquals(univers, session.find(UniversEntity.class, univers.id()).toDomain());
                assertEquals(univers.id(), AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId())).getUniversId());
                assertNull(AventureMapper.toDomain(session.find(AventureEntity.class, sans.getId())).getUniversId());
            });
        }
    }
}
