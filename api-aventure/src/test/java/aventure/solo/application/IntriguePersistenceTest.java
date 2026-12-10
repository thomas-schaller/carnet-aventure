package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.StatutIntrigue;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class IntriguePersistenceTest {
    @Test
    void retainsIdsAndLongDescriptionsAcrossUpdatesAndUnrelatedAdventureSaves() {
        var configuration = new Configuration()
                .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class).addAnnotatedClass(FichePersonnageEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:intrigues-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            aventure.ajouterObjectif(new Intrigue("Même description"));
            aventure.ajouterObjectif(new Intrigue("Même description"));
            aventure.getObjectifs().getFirst().setPonderation(3);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            UUID premierId = entity.getObjectifs().getFirst().getId();
            UUID secondId = entity.getObjectifs().get(1).getId();
            String longue = "Une quête détaillée\n".repeat(150);
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                restored.modifierObjectif(premierId, longue, StatutIntrigue.RESOLVED);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                assertEquals(2, restored.getObjectifs().size());
                var first = restored.getObjectifs().stream().filter(i -> premierId.equals(i.getId())).findFirst().orElseThrow();
                assertEquals(longue, first.getDescription());
                assertEquals(3, first.getPonderation());
                assertEquals(1, restored.getObjectifs().stream().filter(i -> secondId.equals(i.getId())).findFirst().orElseThrow().getPonderation());
                assertEquals(StatutIntrigue.RESOLVED, first.getStatut());
                var second = restored.getObjectifs().stream().filter(i -> secondId.equals(i.getId())).findFirst().orElseThrow();
                assertEquals("Même description", second.getDescription());
                assertEquals(StatutIntrigue.ACTIVE, second.getStatut());
                restored.setNotes("Une modification sans rapport avec les intrigues");
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var saved = session.find(AventureEntity.class, entity.getId());
                assertEquals(Set.of(premierId, secondId), new HashSet<>(saved.getObjectifs().stream().map(ObjectifEntity::getId).toList()));
                assertEquals(2L, session.createSelectionQuery("select count(o) from ObjectifEntity o", Long.class).getSingleResult());
            });
            factory.inTransaction(session -> session.createNativeMutationQuery("update objectif set ponderation = null where id = :id")
                    .setParameter("id", premierId).executeUpdate());
            factory.inTransaction(session -> assertEquals(1, AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()))
                    .getObjectifs().stream().filter(i -> premierId.equals(i.getId())).findFirst().orElseThrow().getPonderation()));
        }
    }
}
