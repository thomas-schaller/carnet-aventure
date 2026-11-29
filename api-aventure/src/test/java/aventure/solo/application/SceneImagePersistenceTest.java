package aventure.solo.application;

import aventure.solo.model.Aventure;
import aventure.solo.model.Scene;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.Base64;
import static org.junit.jupiter.api.Assertions.*;

class SceneImagePersistenceTest {
    @Test
    void storesReloadsReplacesAndRemovesAnImageInTheDatabase() {
        var configuration = new Configuration()
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:scene-image")
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            String image = "data:image/png;base64," + Base64.getEncoder().encodeToString(new byte[4096]);
            Aventure aventure = new Aventure("Voyage", 5);
            Scene scene = new Scene("Départ", "Description");
            scene.setImage(image);
            aventure.ajouterScene(scene);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            var id = entity.getId();
            var sceneId = entity.getScenes().getFirst().getId();
            factory.inTransaction(session -> {
                Aventure restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                assertEquals(image, restored.getScenes().getFirst().getImage());
                restored.getScenes().getFirst().setImage("data:image/jpeg;base64,aW1hZ2U=");
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                Aventure restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                assertEquals("data:image/jpeg;base64,aW1hZ2U=", restored.getScenes().getFirst().getImage());
                assertEquals(sceneId, restored.getScenes().getFirst().getId());
                restored.getScenes().getFirst().setImage(null);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> assertNull(session.find(SceneEntity.class, sceneId).getImage()));
        }
    }

    @Test
    void acceptsAnImageOfExactlyFiveMegabytes() {
        Scene scene = new Scene("Titre", "Description");
        String image = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(new byte[5 * 1024 * 1024]);
        scene.setImage(image);
        assertEquals(image, scene.getImage());
    }

    @Test
    void rejectsUnsupportedOversizedOrInvalidImages() {
        Scene scene = new Scene("Titre", "Description");
        assertNull(scene.getImage());
        for (String invalid : new String[] { "https://example.com/image.png", "data:image/svg+xml;base64,aW1hZ2U=",
                "data:image/png;base64,", "data:image/png;base64,invalid!",
                "data:image/png;base64," + Base64.getEncoder().encodeToString(new byte[5 * 1024 * 1024 + 1]) }) {
            assertThrows(IllegalArgumentException.class, () -> scene.setImage(invalid));
        }
    }
}
