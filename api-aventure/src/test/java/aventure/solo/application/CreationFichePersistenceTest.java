package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.model.creation.ChoixCreation;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import aventure.solo.value.SystemeJeu;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class CreationFichePersistenceTest {
    @Test
    void persistsClassOriginAndOrderedChoicesAndRevalidatesOnReload() {
        var configuration = new Configuration()
                .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class).addAnnotatedClass(FichePersonnageEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:creation-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        var choix = new ChoixCreation(Map.of("classe", "GUERRIER", "origine", "SOLDAT", "espece", "NAIN", "methode", "STANDARD",
                "equipement", "Choix du livre", "aptitudes", "Défense et bottes d’arme", "outils", "Jeu de dés"),
                Map.of("FORCE", 15, "DEXTERITE", 14, "CONSTITUTION", 13, "INTELLIGENCE", 8, "SAGESSE", 10, "CHARISME", 12),
                Map.of("FORCE", 2, "CONSTITUTION", 1), Map.of(),
                Map.of("competencesClasse", List.of("PERCEPTION", "SURVIE"), "langues", List.of("ELFIQUE", "NAIN")));
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of(), choix, true);
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
            var personnage = new Personnage("Arthur", "Guerrier nain");
            personnage.setFiche(fiche);
            aventure.ajouterGroupe(personnage);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var saved = ((Personnage) restored.getGroupes().getFirst()).getFiche();
                assertTrue(saved.isCreationValidee());
                assertEquals("GUERRIER", saved.getClasse());
                assertEquals(choix, saved.getCreation());
                assertEquals(List.of("ELFIQUE", "NAIN"), saved.getCreation().selection("langues"));
                assertEquals(17, saved.getCaracteristiques().get("FORCE"));
                assertEquals(13, saved.getValeursDerivees().get("PV_INITIAUX"));
                var draft = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, saved.getCaracteristiques(), saved.getCompetences(), choix, false);
                restored.modifierFiche(restored.getGroupes().stream().map(Personnage.class::cast).findFirst().orElseThrow().getId(), draft);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> assertFalse(((Personnage) AventureMapper.toDomain(
                    session.find(AventureEntity.class, entity.getId())).getGroupes().getFirst()).getFiche().isCreationValidee()));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var p = restored.getPersonnages().getFirst();
                restored.modifierFiche(p.getId(), fiche);
                var scores = new HashMap<>(fiche.getCaracteristiques()); scores.put("FORCE", 20);
                restored.actualiserFiche(p.getId(), 4, scores, fiche.getCompetences());
                assertTrue(p.getFiche().isCreationValidee()); assertEquals(choix, p.getFiche().getCreation());
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var saved = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId())).getPersonnages().getFirst().getFiche();
                assertEquals(4, saved.getNiveau()); assertEquals(20, saved.getCaracteristiques().get("FORCE"));
                assertTrue(saved.isCreationValidee()); assertTrue(saved.isProgression()); assertEquals(choix, saved.getCreation());
                assertEquals(5, saved.getValeursDerivees().get("MOD_FORCE"));
            });
        }
    }
}
