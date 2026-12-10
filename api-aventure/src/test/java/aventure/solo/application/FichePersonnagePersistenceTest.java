package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.SystemeJeu;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.sql.DriverManager;
import java.util.Map;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class FichePersonnagePersistenceTest {
    @Test
    void migratesLegacyAdventuresAndPersistsReplacesAndDeletesOptionalSheets() throws Exception {
        String url = "jdbc:h2:mem:fiches-" + UUID.randomUUID();
        // Existing adventures must remain readable without inventing their game system.
        try (var connection = DriverManager.getConnection(url + ";DB_CLOSE_DELAY=-1")) {
            var statement = connection.createStatement();
            statement.execute("create table aventure (id uuid primary key, titre varchar(255), chaosFactor integer, notes varchar(5000))");
            UUID legacyId = UUID.randomUUID();
            statement.execute("insert into aventure (id, titre, chaosFactor) values ('" + legacyId + "', 'Ancienne aventure', 5)");
            statement.execute("create table personnage (id uuid primary key, name varchar(255), description varchar(2000), aventure_id uuid)");
            UUID legacyPersonnageId = UUID.randomUUID();
            statement.execute("insert into personnage (id, name, description, aventure_id) values ('" + legacyPersonnageId
                    + "', 'Ancien personnage', 'Description conservée', '" + legacyId + "')");
            var configuration = new Configuration()
                    .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                    .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                    .addAnnotatedClass(CommunauteEntity.class).addAnnotatedClass(FichePersonnageEntity.class)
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
                for (SystemeJeu systeme : SystemeJeu.values()) {
                    String caracteristique = systeme == SystemeJeu.DND_5E_2024 ? "FORCE" : "CORPS";
                    Aventure aventure = new Aventure("Voyage", 5);
                    aventure.setSystemeJeu(systeme);
                    Personnage personnage = new Personnage("Arthur", "Roi");
                    aventure.ajouterGroupe(personnage);
                    var entity = AventureMapper.toEntity(aventure);
                    factory.inTransaction(session -> session.persist(entity));
                    UUID id = entity.getId();
                    UUID personnageId = entity.getPersonnages().getFirst().getId();
                    factory.inTransaction(session -> {
                        var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                        assertNull(((Personnage) restored.getGroupes().getFirst()).getFiche());
                        restored.modifierFiche(personnageId, new FichePersonnage(systeme, 1,
                                Map.of(caracteristique, 5), Map.of("ATHLETISME", 2)));
                        restored.modifierTypePersonnage(personnageId, true);
                        session.merge(AventureMapper.toEntity(restored));
                    });
                    UUID[] oldFicheId = new UUID[1];
                    factory.inTransaction(session -> {
                        var saved = session.find(AventureEntity.class, id);
                        oldFicheId[0] = saved.getPersonnages().getFirst().getFiche().getId();
                        var restored = AventureMapper.toDomain(saved);
                        var p = restored.getPersonnagesJoueurs().getFirst();
                        assertEquals(personnageId, p.getId());
                        assertTrue(p.estJoueur());
                        assertEquals(systeme, restored.getSystemeJeu());
                        assertEquals(systeme, p.getFiche().getSystemeJeu());
                        assertEquals(Map.of(caracteristique, 5), p.getFiche().getCaracteristiques());
                        assertEquals(Map.of("ATHLETISME", 2), p.getFiche().getCompetences());
                        restored.modifierFiche(personnageId, new FichePersonnage(systeme, 2, Map.of(), Map.of()));
                        session.merge(AventureMapper.toEntity(restored));
                    });
                    factory.inTransaction(session -> {
                        assertNull(session.find(FichePersonnageEntity.class, oldFicheId[0]));
                        var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                        assertEquals(2, restored.getPersonnagesJoueurs().getFirst().getFiche().getNiveau());
                        assertThrows(IllegalArgumentException.class, () -> restored.modifierFiche(personnageId, null));
                        restored.modifierTypePersonnage(personnageId, false);
                        restored.modifierFiche(personnageId, null);
                        session.merge(AventureMapper.toEntity(restored));
                    });
                    factory.inTransaction(session -> assertNull(session.find(AventureEntity.class, id)
                            .getPersonnages().getFirst().getFiche()));
                }
                factory.inTransaction(session -> assertEquals(0L,
                        session.createSelectionQuery("select count(f) from FichePersonnageEntity f", Long.class).getSingleResult()));
            } finally { statement.execute("drop all objects"); statement.execute("shutdown"); }
        }
    }
}
