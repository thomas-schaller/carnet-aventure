package aventure.solo.configuration;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.context.annotation.DependsOn;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.*;
import java.util.ArrayList;

/** Remplace les anciennes listes fermées sans toucher aux références ni au journal. */
@Component
@DependsOn("entityManagerFactory")
public class MigrationSystemesJeu implements InitializingBean {
    private final DataSource dataSource;
    public MigrationSystemesJeu(DataSource dataSource) { this.dataSource = dataSource; }

    @Override public void afterPropertiesSet() throws SQLException {
        try (var connexion = dataSource.getConnection()) {
            String moteur = connexion.getMetaData().getDatabaseProductName();
            boolean postgres = "PostgreSQL".equals(moteur);
            if (!postgres && !"H2".equals(moteur)) return;
            migrer(connexion, postgres, "aventure", "systeme_jeu");
            migrer(connexion, postgres, "personnage", "fiche_externe_systeme");
        }
    }

    private void migrer(Connection connexion, boolean postgres, String table, String colonne) throws SQLException {
        String schema = connexion.getSchema(), type;
        try (var requete = connexion.prepareStatement("""
                SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = ? AND LOWER(TABLE_NAME) = ? AND LOWER(COLUMN_NAME) = ?
                """)) {
            requete.setString(1, schema); requete.setString(2, table); requete.setString(3, colonne);
            try (var lignes = requete.executeQuery()) {
                if (!lignes.next()) return;
                table = lignes.getString(1); colonne = lignes.getString(2); type = lignes.getString(3);
            }
        }
        String cible = identifiant(schema) + "." + identifiant(table);
        String champ = identifiant(colonne);
        String contraintes = postgres ? """
                SELECT c.conname, pg_get_constraintdef(c.oid)
                FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid
                JOIN pg_namespace n ON n.oid = t.relnamespace
                WHERE n.nspname = ? AND t.relname = ? AND c.contype = 'c'
                """ : """
                SELECT tc.CONSTRAINT_NAME, cc.CHECK_CLAUSE
                FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS tc
                JOIN INFORMATION_SCHEMA.CHECK_CONSTRAINTS cc
                  ON cc.CONSTRAINT_CATALOG = tc.CONSTRAINT_CATALOG
                 AND cc.CONSTRAINT_SCHEMA = tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME = tc.CONSTRAINT_NAME
                WHERE tc.TABLE_SCHEMA = ? AND tc.TABLE_NAME = ? AND tc.CONSTRAINT_TYPE = 'CHECK'
                """;
        var obsoletes = new ArrayList<String>();
        try (var requete = connexion.prepareStatement(contraintes)) {
            requete.setString(1, schema); requete.setString(2, table);
            try (var lignes = requete.executeQuery()) {
                while (lignes.next())
                    if (ancienneContrainte(lignes.getString(2), colonne)) obsoletes.add(lignes.getString(1));
            }
        }
        try (var statement = connexion.createStatement()) {
            for (String nom : obsoletes) statement.execute("ALTER TABLE " + cible + " DROP CONSTRAINT " + identifiant(nom));
            if ("ENUM".equalsIgnoreCase(type))
                statement.execute("ALTER TABLE " + cible + " ALTER COLUMN " + champ + " VARCHAR(255)");
            statement.executeUpdate("UPDATE " + cible + " SET " + champ + " = 'DND_2024' WHERE " + champ + " = 'DND_5E_2024'");
            statement.executeUpdate("UPDATE " + cible + " SET " + champ + " = 'THE_ONE_RING_2E' WHERE " + champ + " = 'ANNEAU_UNIQUE_V2'");
        }
    }

    static boolean ancienneContrainte(String expression, String colonne) {
        String normalisee = expression.replaceAll("::(?:character varying|text)(?:\\[\\])?", "")
                .replace("CHECK", "").replaceAll("[\\s()\"]", "").toUpperCase(java.util.Locale.ROOT);
        String champ = colonne.toUpperCase(java.util.Locale.ROOT);
        String valeurs = "(?:'DND_5E_2024','ANNEAU_UNIQUE_V2'|'ANNEAU_UNIQUE_V2','DND_5E_2024')";
        return normalisee.matches(champ + "(?:IN|=ANYARRAY)\\[?" + valeurs + "\\]?");
    }

    private static String identifiant(String valeur) {
        return "\"" + valeur.replace("\"", "\"\"") + "\"";
    }
}
