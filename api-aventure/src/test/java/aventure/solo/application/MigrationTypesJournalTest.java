package aventure.solo.application;

import aventure.solo.configuration.MigrationTypesJournal;
import aventure.solo.model.EntreeJournal;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import java.sql.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class MigrationTypesJournalTest {
    private static final String ANCIENS = "'NOTE','ORACLE','DES','ACTION_PJ','EVENEMENT_ALEATOIRE','TEST_SCENE','CREATION_SCENE'";
    @Test
    void upgradesNativeEnumsWithoutLosingExistingEntriesAndIsIdempotent() throws Exception {
        verifierMigration("ENUM(" + ANCIENS + ")", "");
    }
    @Test
    void updatesLegacyCheckConstraintsAndPreservesUnrelatedChecks() throws Exception {
        verifierMigration("VARCHAR(255)", ", CONSTRAINT ancien_type CHECK (type IN (" + ANCIENS + "))");
    }
    private void verifierMigration(String type, String contrainte) throws Exception {
        var source = new DriverManagerDataSource("jdbc:h2:mem:migration-journal-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1", "sa", "");
        var migration = new MigrationTypesJournal(source);
        try (var connexion = source.getConnection(); var sql = connexion.createStatement()) {
            sql.execute("CREATE TABLE journal_entree (id UUID PRIMARY KEY, type " + type
                    + ", contenu VARCHAR(20000), CONSTRAINT texte_requis CHECK (LENGTH(contenu) > 0)" + contrainte + ")");
            UUID ancienne = UUID.randomUUID();
            sql.execute("INSERT INTO journal_entree VALUES ('" + ancienne + "', 'NOTE', 'Texte historique')");
            assertThrows(SQLException.class, () -> sql.execute("INSERT INTO journal_entree VALUES (RANDOM_UUID(), 'MOTS', 'Avant migration')"));
            migration.afterPropertiesSet(); migration.afterPropertiesSet();
            for (var valeur : EntreeJournal.Type.values()) {
                sql.execute("INSERT INTO journal_entree VALUES (RANDOM_UUID(), '" + valeur.name() + "', 'Événement')");
            }
            try (var ligne = sql.executeQuery("SELECT contenu, type FROM journal_entree WHERE id = '" + ancienne + "'")) {
                assertTrue(ligne.next()); assertEquals("Texte historique", ligne.getString(1)); assertEquals("NOTE", ligne.getString(2));
            }
            try (var ligne = sql.executeQuery("SELECT COUNT(*) FROM journal_entree")) {
                assertTrue(ligne.next()); assertEquals(EntreeJournal.Type.values().length + 1, ligne.getInt(1));
            }
            assertThrows(SQLException.class, () -> sql.execute("INSERT INTO journal_entree VALUES (RANDOM_UUID(), 'INCONNU', 'Invalide')"));
            assertThrows(SQLException.class, () -> sql.execute("INSERT INTO journal_entree VALUES (RANDOM_UUID(), 'MOTS', '')"));
            // Une deuxième mise à niveau après de vraies insertions conserve également MOTS.
            migration.afterPropertiesSet();
        }
    }
    @Test
    void allowsStartupWhenTheJournalTableDoesNotExistYet() throws Exception {
        var source = new DriverManagerDataSource("jdbc:h2:mem:sans-journal-" + UUID.randomUUID(), "sa", "");
        new MigrationTypesJournal(source).afterPropertiesSet();
    }
}
