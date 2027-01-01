package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import aventure.solo.value.SystemeJeu;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class CreationFichePersistenceTest {
    @org.junit.jupiter.params.ParameterizedTest
    @org.junit.jupiter.params.provider.ValueSource(strings = {"DND_2024", "THE_ONE_RING_2E", "BRUME_1"})
    void persistsOnlyTheExternalReferenceWhilePreservingPlayerRoleAndNarrativeData(String systemeId) {
        var configuration = new Configuration().addAnnotatedClass(EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:reference-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5); aventure.setSystemeJeu(new SystemeJeu(systemeId));
            var personnage = new Personnage("Arthur", "Roi");
            var reference = new ReferenceFiche(UUID.randomUUID(), new SystemeJeu(systemeId), "http://fiches:8080");
            personnage.setReferenceFiche(reference); personnage.setEstJoueur(true);
            personnage.ajouterHistorique("Arrivée au village"); personnage.ajouterObjetInventaire("Une lettre");
            // Une consultation enrichit seulement la vue : ses valeurs ne sont pas sauvegardées dans le carnet.
            personnage.setFiche(FichePersonnage.lectureExterne(new SystemeJeu(systemeId), 3, Map.of("FORCE", 18), Map.of("ATHLETISME", 6), Map.of(), true));
            aventure.ajouterGroupe(personnage); var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var saved = restored.getPersonnagesJoueurs().getFirst();
                assertEquals(reference, saved.getReferenceFiche()); assertNotEquals(saved.getId(), reference.id());
                assertEquals("Arthur", saved.getNom()); assertEquals("Roi", saved.getDescription());
                assertEquals(List.of("Une lettre"), saved.getInventaire()); assertEquals("Arrivée au village", saved.getHistorique());
                assertTrue(saved.getFiche().getCaracteristiques().isEmpty());
                assertThrows(IllegalArgumentException.class, () -> saved.setReferenceFiche(null));
                restored.modifierTypePersonnage(saved.getId(), false); saved.setReferenceFiche(null);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                assertNull(AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId())).getPersonnages().getFirst().getReferenceFiche());
                boolean ficheLocale = session.doReturningWork(connection -> {
                    try (var tables = connection.getMetaData().getTables(null, null, "FICHE_PERSONNAGE", new String[]{"TABLE"})) {
                        return tables.next();
                    }
                });
                assertFalse(ficheLocale, "Le carnet ne doit plus créer de table de fiches locales.");
            });
        }
    }
}
