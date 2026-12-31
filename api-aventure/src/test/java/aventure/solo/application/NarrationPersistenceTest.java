package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class NarrationPersistenceTest {
    private static final String IMAGE = "data:image/png;base64,iVBORw0KGgo=";
    @Test
    void reloadsNamesImagesColorsAndOrderedPassagesInBothScenesAndJournal() {
        var configuration = new Configuration()
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(EntreeJournalEntity.class)
                .addAnnotatedClass(SceneEntity.class).addAnnotatedClass(ObjectifEntity.class)
                .addAnnotatedClass(PersonnageEntity.class).addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:narration-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            var personnage = new Personnage("", "Un inconnu"); personnage.setCouleur("#123456"); aventure.ajouterGroupe(personnage);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(s -> s.persist(entity));
            factory.inTransaction(s -> {
                var restored = AventureMapper.toDomain(s.find(AventureEntity.class, entity.getId()));
                var p = restored.getPersonnages().getFirst();
                var dialogue = new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DIALOGUE, "Bienvenue", p.getId(), p.getNom(), null);
                var description = new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DESCRIPTION, "Un vieux pont", null, null, IMAGE);
                restored.ajouterEntreeJournal(new EntreeJournal(dialogue.id(), Instant.now(), 1, EntreeJournal.Type.DIALOGUE, "Bienvenue", Map.of(), dialogue));
                restored.ajouterEntreeJournal(new EntreeJournal(description.id(), Instant.now(), 1, EntreeJournal.Type.DESCRIPTION, "Un vieux pont", Map.of(), description));
                var texte = new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DESCRIPTION, "<p><strong>Le combat</strong></p><img src=\"" + IMAGE + "\">", null, null, null, true, true);
                var scene = new Scene("Le pont", "Résumé"); scene.setPassages(List.of(dialogue, description, texte)); restored.ajouterScene(scene);
                p.nommer("Éloi"); p.setImage(IMAGE);
                s.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(s -> {
                var restored = AventureMapper.toDomain(s.find(AventureEntity.class, entity.getId()));
                var passages = restored.getScenes().getFirst().getPassages();
                assertEquals(3, passages.size()); assertEquals("Inconnu", passages.getFirst().nom());
                assertEquals(IMAGE, passages.get(1).image());
                assertEquals(passages.subList(0, 2), restored.getJournal().stream().map(EntreeJournal::passage).toList());
                assertTrue(passages.getLast().texteLibre());
                assertTrue(passages.getLast().texteRiche());
                assertTrue(passages.getLast().texte().contains("<strong>Le combat</strong>"));
                var p = restored.getPersonnages().getFirst();
                assertEquals("Éloi", p.getNom()); assertEquals(IMAGE, p.getImage()); assertEquals("#123456", p.getCouleur());
                assertEquals(p.getId(), passages.getFirst().personnageId());
            });
        }
    }
}
