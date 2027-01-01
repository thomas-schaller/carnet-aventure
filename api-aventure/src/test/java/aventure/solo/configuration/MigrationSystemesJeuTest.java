package aventure.solo.configuration;

import org.h2.jdbcx.JdbcDataSource;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class MigrationSystemesJeuTest {
    @Test void migreLesDeuxColonnesSansPerteEtAccepteUnTroisiemeSysteme() throws Exception {
        var ds = new JdbcDataSource();
        ds.setURL("jdbc:h2:mem:systemes-" + UUID.randomUUID() + ";DB_CLOSE_DELAY=-1");
        try (var c = ds.getConnection(); var s = c.createStatement()) {
            s.execute("CREATE TABLE aventure(id INT PRIMARY KEY, systeme_jeu ENUM('DND_5E_2024','ANNEAU_UNIQUE_V2'), notes VARCHAR(255))");
            s.execute("CREATE TABLE personnage(id INT PRIMARY KEY, fiche_externe_systeme VARCHAR(255) CHECK (fiche_externe_systeme IN ('DND_5E_2024','ANNEAU_UNIQUE_V2')), reference VARCHAR(255))");
            s.execute("CREATE TABLE journal_entree(id INT PRIMARY KEY, texte VARCHAR(255))");
            s.execute("INSERT INTO aventure VALUES(1,'DND_5E_2024','notes'),(2,'ANNEAU_UNIQUE_V2','autre'),(3,NULL,'historique')");
            s.execute("INSERT INTO personnage VALUES(1,'ANNEAU_UNIQUE_V2','fiche-1')");
            s.execute("INSERT INTO journal_entree VALUES(1,'résultat historique')");
            var migration = new MigrationSystemesJeu(ds);
            migration.afterPropertiesSet(); migration.afterPropertiesSet();
            try (var r = s.executeQuery("SELECT systeme_jeu, notes FROM aventure ORDER BY id")) {
                assertTrue(r.next()); assertEquals("DND_2024", r.getString(1)); assertEquals("notes", r.getString(2));
                assertTrue(r.next()); assertEquals("THE_ONE_RING_2E", r.getString(1));
                assertTrue(r.next()); assertNull(r.getString(1));
            }
            try (var r = s.executeQuery("SELECT fiche_externe_systeme, reference FROM personnage")) {
                assertTrue(r.next()); assertEquals("THE_ONE_RING_2E", r.getString(1)); assertEquals("fiche-1", r.getString(2));
            }
            try (var r = s.executeQuery("SELECT texte FROM journal_entree")) {
                assertTrue(r.next()); assertEquals("résultat historique", r.getString(1));
            }
            s.execute("INSERT INTO aventure VALUES(4,'BRUME_1','nouvelle')");
            s.execute("INSERT INTO personnage VALUES(2,'BRUME_1','fiche-2')");
        }
    }

    @Test void reconnaitUniquementLesContraintesEnumHistoriques() {
        assertTrue(MigrationSystemesJeu.ancienneContrainte("CHECK (((systeme_jeu)::text = ANY ((ARRAY['DND_5E_2024'::character varying, 'ANNEAU_UNIQUE_V2'::character varying])::text[])))", "systeme_jeu"));
        assertFalse(MigrationSystemesJeu.ancienneContrainte("CHECK (systeme_jeu IN ('BRUME_1','BRUME_2'))", "systeme_jeu"));
        assertFalse(MigrationSystemesJeu.ancienneContrainte("CHECK (autre IN ('DND_5E_2024','ANNEAU_UNIQUE_V2'))", "systeme_jeu"));
    }
}
