package aventure.solo.application;

import aventure.solo.moteur.oracle.persistence.entity.ConfigurationGenerateurMotsEntity;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class GenerateurMotsConfigurationPersistenceTest {
    @Test
    void keepsTheConfiguredUrlAcrossSessionsAndReplacesTheSingleSetting() {
        var configuration = new Configuration().addAnnotatedClass(ConfigurationGenerateurMotsEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:config-mots-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            factory.inTransaction(session -> session.merge(new ConfigurationGenerateurMotsEntity("http://premier:8080")));
            factory.inTransaction(session -> assertEquals("http://premier:8080", session.find(ConfigurationGenerateurMotsEntity.class, 1).getUrl()));
            factory.inTransaction(session -> session.merge(new ConfigurationGenerateurMotsEntity("https://autre.example")));
            factory.inTransaction(session -> {
                assertEquals("https://autre.example", session.find(ConfigurationGenerateurMotsEntity.class, 1).getUrl());
                assertEquals(1L, session.createSelectionQuery("select count(c) from ConfigurationGenerateurMotsEntity c", Long.class).getSingleResult());
            });
        }
    }
}
