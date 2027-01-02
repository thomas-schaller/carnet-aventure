package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.MaitriseScene;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class JournalPersistenceTest {
    @Test
    void preservesOrderedEntriesAndTheirDetailsAcrossSceneCreationAndReloads() {
        var configuration = new Configuration()
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(EntreeJournalEntity.class)
                .addAnnotatedClass(SceneEntity.class).addAnnotatedClass(ObjectifEntity.class)
                .addAnnotatedClass(PersonnageEntity.class).addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:journal-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            var note = new EntreeJournal(UUID.randomUUID(), Instant.parse("2026-12-10T09:00:00.123456789Z"), 1,
                    EntreeJournal.Type.NOTE, "Le départ", Map.of());
            var roll = new EntreeJournal(UUID.randomUUID(), Instant.parse("2026-12-10T09:01:00Z"), 1,
                    EntreeJournal.Type.DES, "2d6 : 8", Map.of("des", "2d6", "resultats", "3,5", "total", "8"));
            assertEquals(Instant.parse("2026-12-10T09:00:00.123456Z"), note.date());
            aventure.ajouterEntreeJournal(note); aventure.ajouterEntreeJournal(roll);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                assertEquals(List.of(note, roll), restored.getJournal());
                var scene = new Scene("Départ", note.contenu());
                scene.setMaitrise(MaitriseScene.MAITRISEE);
                restored.creerScene(scene);
                restored.ajouterEntreeJournal(new EntreeJournal(UUID.randomUUID(), Instant.now(), 2,
                        EntreeJournal.Type.MOTS, "Explorer — Danger", Map.of("table", "ACTIONS", "mot1", "Explorer", "mot2", "Danger")));
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                assertEquals(4, restored.getChaosFactor());
                assertEquals(MaitriseScene.MAITRISEE, restored.getScenes().getFirst().getMaitrise());
                assertEquals(5, restored.getScenes().getFirst().getChaosAvant());
                assertEquals(4, restored.getScenes().getFirst().getChaosApres());
                assertEquals(3, restored.getJournal().size());
                assertEquals(note, restored.getJournal().get(0)); assertEquals(roll, restored.getJournal().get(1));
                assertEquals(2, restored.getJournal().get(2).numeroScene());
                assertEquals(EntreeJournal.Type.MOTS, restored.getJournal().get(2).type());
                assertEquals("Danger", restored.getJournal().get(2).donnees().get("mot2"));
                assertEquals(2, restored.getNumeroSceneEnPreparation());
            });
        }
    }
}
