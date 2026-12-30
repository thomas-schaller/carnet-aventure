package aventure.solo.configuration;

import aventure.solo.model.EntreeJournal;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.context.annotation.DependsOn;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.*;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Mise à niveau ciblée des anciens ENUM/CHECK H2 et CHECK PostgreSQL que ddl-auto=update peut laisser inchangés. */
@Component
@DependsOn("entityManagerFactory")
public class MigrationTypesJournal implements InitializingBean {
    private static final Pattern ENUM_CHECK = Pattern.compile(
            "(?is)^\\s*\\(?\\s*\"?TYPE\"?\\s+IN\\s*\\(\\s*'[A-Z_]+'(?:\\s*,\\s*'[A-Z_]+')*\\s*\\)\\s*\\)?\\s*$");
    private static final Pattern VALEUR = Pattern.compile("'([A-Z_]+)'");
    private final DataSource dataSource;
    public MigrationTypesJournal(DataSource dataSource) { this.dataSource = dataSource; }

    @Override
    public void afterPropertiesSet() throws SQLException {
        try (var connexion = dataSource.getConnection()) {
            String moteur = connexion.getMetaData().getDatabaseProductName();
            boolean postgres = "PostgreSQL".equals(moteur);
            if (!postgres && !"H2".equals(moteur)) return;
            String schema = connexion.getSchema();
            String table = null, colonne = null, type = null;
            try (var requete = connexion.prepareStatement("""
                    SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
                    WHERE TABLE_SCHEMA = ? AND LOWER(TABLE_NAME) = 'journal_entree' AND LOWER(COLUMN_NAME) = 'type'
                    """)) {
                requete.setString(1, schema);
                try (var lignes = requete.executeQuery()) {
                    if (lignes.next()) { table = lignes.getString(1); colonne = lignes.getString(2); type = lignes.getString(3); }
                }
            }
            if (table == null) return;
            String cible = identifiant(schema) + "." + identifiant(table);
            if ("ENUM".equalsIgnoreCase(type)) {
                executer(connexion, "ALTER TABLE " + cible + " ALTER COLUMN " + identifiant(colonne) + " VARCHAR(255)");
            }
            var valeurs = Arrays.stream(EntreeJournal.Type.values()).map(Enum::name).collect(Collectors.toSet());
            var obsolete = new ArrayList<String>();
            boolean conforme = false;
            String contraintes = postgres ? """
                    SELECT c.conname, pg_get_constraintdef(c.oid)
                    FROM pg_constraint c
                    JOIN pg_class t ON t.oid = c.conrelid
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
            try (var requete = connexion.prepareStatement(contraintes)) {
                requete.setString(1, schema); requete.setString(2, table);
                try (var lignes = requete.executeQuery()) {
                    while (lignes.next()) {
                        String expression = lignes.getString(2);
                        boolean creeeParMigration = lignes.getString(1).startsWith("journal_type_");
                        if (!creeeParMigration && !(postgres ? estEnumPostgres(expression) : ENUM_CHECK.matcher(expression).matches())) continue;
                        var autorisees = new HashSet<String>();
                        var match = VALEUR.matcher(expression);
                        while (match.find()) autorisees.add(match.group(1));
                        if (autorisees.equals(valeurs)) conforme = true;
                        else obsolete.add(lignes.getString(1));
                    }
                }
            }
            if (!conforme) {
                String liste = Arrays.stream(EntreeJournal.Type.values()).map(v -> "'" + v.name() + "'")
                        .collect(Collectors.joining(","));
                // Le nom dépend du contenu : une nouvelle liste peut être ajoutée avant de retirer l’ancienne.
                String nom = "journal_type_" + Integer.toUnsignedString(liste.hashCode(), 16);
                String condition = postgres ? identifiant(colonne) + " IN (" + liste + ")"
                        : "ARRAY_CONTAINS(ARRAY[" + liste + "], " + identifiant(colonne) + ")";
                executer(connexion, "ALTER TABLE " + cible + " ADD CONSTRAINT " + identifiant(nom)
                        + " CHECK (" + identifiant(colonne) + " IS NULL OR " + condition + ")");
            }
            for (String nom : obsolete) executer(connexion, "ALTER TABLE " + cible + " DROP CONSTRAINT " + identifiant(nom));
        }
    }
    static boolean estEnumPostgres(String expression) {
        String normalisee = expression.replaceAll("::(?:character varying|text)(?:\\[\\])?", "")
                .replace("CHECK", "").replace("\"type\"", "type").replaceAll("[\\s()]", "");
        return normalisee.matches("type=ANYARRAY\\['[A-Z_]+'(?:,'[A-Z_]+')*\\]");
    }
    private static String identifiant(String valeur) { return "\"" + valeur.replace("\"", "\"\"") + "\""; }
    private static void executer(Connection connexion, String sql) throws SQLException {
        try (var statement = connexion.createStatement()) { statement.execute(sql); }
    }
}
