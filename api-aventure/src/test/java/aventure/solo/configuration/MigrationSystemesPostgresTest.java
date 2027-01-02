package aventure.solo.configuration;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class MigrationSystemesPostgresTest {
    @Test
    @EnabledIfEnvironmentVariable(named = "RECETTE_POSTGRES_URL", matches = ".+")
    void migreLesContraintesHistoriquesSurPostgres() throws Exception {
        String schema = "recette_" + UUID.randomUUID().toString().replace("-", "");
        String url = System.getenv("RECETTE_POSTGRES_URL");
        var admin = new DriverManagerDataSource(url, "carnet_aventure", System.getenv("DB_PASSWORD"));
        try (var c = admin.getConnection(); var s = c.createStatement()) {
            s.execute("CREATE SCHEMA " + schema);
            try {
                var ds = new DriverManagerDataSource(url + "?currentSchema=" + schema,
                        "carnet_aventure", System.getenv("DB_PASSWORD"));
                try (var db = ds.getConnection(); var sql = db.createStatement()) {
                    sql.execute("CREATE TABLE aventure(id INT PRIMARY KEY, systeme_jeu VARCHAR(255) CHECK (systeme_jeu IN ('DND_5E_2024','ANNEAU_UNIQUE_V2')), notes TEXT)");
                    sql.execute("CREATE TABLE personnage(id INT PRIMARY KEY, fiche_externe_systeme VARCHAR(255) CHECK (fiche_externe_systeme IN ('DND_5E_2024','ANNEAU_UNIQUE_V2')), reference TEXT)");
                    sql.execute("CREATE TABLE journal_entree(id INT PRIMARY KEY, texte TEXT)");
                    sql.execute("INSERT INTO aventure VALUES(1,'DND_5E_2024','notes'),(2,'ANNEAU_UNIQUE_V2','autre')");
                    sql.execute("INSERT INTO personnage VALUES(1,'DND_5E_2024','fiche-1'),(2,'ANNEAU_UNIQUE_V2','fiche-2')");
                    sql.execute("INSERT INTO journal_entree VALUES(1,'résultat historique')");
                    var migration = new MigrationSystemesJeu(ds);
                    migration.afterPropertiesSet();
                    migration.afterPropertiesSet();
                    try (var r = sql.executeQuery("SELECT id,systeme_jeu,notes FROM aventure ORDER BY id")) {
                        assertTrue(r.next()); assertEquals(1,r.getInt(1)); assertEquals("DND_2024",r.getString(2)); assertEquals("notes",r.getString(3));
                        assertTrue(r.next()); assertEquals(2,r.getInt(1)); assertEquals("THE_ONE_RING_2E",r.getString(2)); assertEquals("autre",r.getString(3));
                        assertFalse(r.next());
                    }
                    try (var r = sql.executeQuery("SELECT id,fiche_externe_systeme,reference FROM personnage ORDER BY id")) {
                        assertTrue(r.next()); assertEquals(1,r.getInt(1)); assertEquals("DND_2024",r.getString(2)); assertEquals("fiche-1",r.getString(3));
                        assertTrue(r.next()); assertEquals(2,r.getInt(1)); assertEquals("THE_ONE_RING_2E",r.getString(2)); assertEquals("fiche-2",r.getString(3));
                        assertFalse(r.next());
                    }
                    try (var r = sql.executeQuery("SELECT texte FROM journal_entree WHERE id=1")) {
                        assertTrue(r.next()); assertEquals("résultat historique",r.getString(1));
                    }
                    sql.execute("INSERT INTO aventure VALUES(3,'DEMO','nouvelle')");
                    sql.execute("INSERT INTO personnage VALUES(3,'DEMO','fiche-3')");
                }
            } finally {
                s.execute("DROP SCHEMA " + schema + " CASCADE");
            }
        }
    }
}
