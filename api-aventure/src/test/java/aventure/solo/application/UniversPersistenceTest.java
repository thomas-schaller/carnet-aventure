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
