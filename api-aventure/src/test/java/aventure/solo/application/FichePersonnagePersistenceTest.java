package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.sql.DriverManager;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class FichePersonnagePersistenceTest {
    @Test
    void readsLegacyNarrativeCharactersWithoutMigratingTheirLocalSheets() throws Exception {
        String url = "jdbc:h2:mem:fiches-" + UUID.randomUUID();
        // Existing adventures must remain readable without inventing their game system.
        try (var connection = DriverManager.getConnection(url + ";DB_CLOSE_DELAY=-1")) {
            var statement = connection.createStatement();
            statement.execute("create table aventure (id uuid primary key, titre varchar(255), chaosFactor integer, notes varchar(5000))");
            UUID legacyId = UUID.randomUUID();
            statement.execute("insert into aventure (id, titre, chaosFactor) values ('" + legacyId + "', 'Ancienne aventure', 5)");
            statement.execute("create table fiche_personnage (id uuid primary key, niveau integer)");
            UUID legacyFicheId = UUID.randomUUID();
            statement.execute("insert into fiche_personnage (id, niveau) values ('" + legacyFicheId + "', 4)");
            statement.execute("create table personnage (id uuid primary key, name varchar(255), description varchar(2000), aventure_id uuid)");
            UUID legacyPersonnageId = UUID.randomUUID();
            statement.execute("insert into personnage (id, name, description, aventure_id) values ('" + legacyPersonnageId
                    + "', 'Ancien personnage', 'Description conservée', '" + legacyId + "')");
            var configuration = new Configuration()
                    .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                    .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                    .addAnnotatedClass(CommunauteEntity.class)
                    .setProperty("hibernate.connection.url", url)
                    .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                    .setProperty("hibernate.hbm2ddl.auto", "update");
            try (var factory = configuration.buildSessionFactory()) {
                factory.inTransaction(session -> assertNull(AventureMapper.toDomain(
                        session.find(AventureEntity.class, legacyId)).getSystemeJeu()));
                factory.inTransaction(session -> session.find(PersonnageEntity.class, legacyPersonnageId).setEstJoueur(true));
                factory.inTransaction(session -> {
                    var ancien = (Personnage) AventureMapper.toDomain(session.find(AventureEntity.class, legacyId))
                            .getGroupes().getFirst();
                    assertEquals(legacyPersonnageId, ancien.getId());
                    assertEquals("Description conservée", ancien.getDescription());
                    assertNull(ancien.getFiche());
                    assertEquals(1, ancien.getPonderation());
                    assertFalse(ancien.estJoueur());
                });
                factory.inTransaction(session -> {
                    int niveauConserve = session.doReturningWork(connexionFiches -> {
                        try (var requete = connexionFiches.prepareStatement("select niveau from fiche_personnage where id = ?")) {
                            requete.setObject(1, legacyFicheId);
                            try (var resultat = requete.executeQuery()) {
                                assertTrue(resultat.next());
                                return resultat.getInt(1);
                            }
                        }
                    });
                    assertEquals(4, niveauConserve, "Les anciennes tables sont conservées sans migration des fiches.");
                });
            } finally { statement.execute("drop all objects"); statement.execute("shutdown"); }
        }
    }
}
