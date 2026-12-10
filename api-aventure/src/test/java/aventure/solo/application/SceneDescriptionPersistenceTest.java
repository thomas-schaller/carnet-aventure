package aventure.solo.application;

import aventure.solo.moteur.oracle.persistence.entity.*;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;

import java.sql.DriverManager;
import java.util.Base64;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class SceneDescriptionPersistenceTest {
    @Test
    void migratesExistingDescriptionsAndSavesInlineImagesOnUpdateAndCreation() throws Exception {
        String url = "jdbc:h2:mem:scene-description-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1";
        UUID existingId = UUID.randomUUID();
        try (var connection = DriverManager.getConnection(url); var statement = connection.createStatement()) {
            statement.execute("create table scene (id uuid primary key, titre varchar(255), description varchar(2000), numero integer, aventure_id uuid)");
            try (var insert = connection.prepareStatement("insert into scene (id, titre, description, numero) values (?, ?, ?, 1)")) {
                insert.setObject(1, existingId);
                insert.setString(2, "Scène existante");
                insert.setString(3, "Texte conservé");
                insert.executeUpdate();
            }
        }
        var configuration = new Configuration()
                .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class).addAnnotatedClass(FichePersonnageEntity.class)
                .setProperty("hibernate.connection.url", url)
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "update");
        try (var factory = configuration.buildSessionFactory()) {
            String description = "<p>Texte de la scène</p><p><img src=\"data:image/png;base64,"
                    + Base64.getEncoder().encodeToString(new byte[5 * 1024 * 1024]) + "\"></p>";
            factory.inTransaction(session -> {
                SceneEntity scene = session.find(SceneEntity.class, existingId);
                assertEquals("Texte conservé", scene.getDescription());
                scene.setDescription(description);
            });
            SceneEntity created = new SceneEntity();
            created.setTitre("Nouvelle scène");
            created.setDescription(description);
            created.setNumero(2);
            factory.inTransaction(session -> session.persist(created));
            factory.inTransaction(session -> {
                assertEquals(description, session.find(SceneEntity.class, existingId).getDescription());
                assertEquals("Scène existante", session.find(SceneEntity.class, existingId).getTitre());
                assertEquals(description, session.find(SceneEntity.class, created.getId()).getDescription());
            });
        } finally {
            try (var connection = DriverManager.getConnection(url); var statement = connection.createStatement()) {
                statement.execute("drop all objects");
                statement.execute("shutdown");
            }
        }
    }
}
