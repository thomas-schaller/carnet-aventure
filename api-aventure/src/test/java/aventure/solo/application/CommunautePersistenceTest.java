package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.TailleCommunaute;
import aventure.solo.value.CadrageImage;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class CommunautePersistenceTest {
    @Test
    void preservesCommunitiesAndMembersWhileChangingWeightAndSupportsLegacyNullWeights() {
        var configuration = new Configuration()
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class).addAnnotatedClass(FichePersonnageEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:communautes-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            for (int i = 0; i < 4; i++) {
                var communaute = new Communaute("Village", TailleCommunaute.VILLAGE);
                communaute.setDescription("Village " + i);
                aventure.ajouterGroupe(communaute);
            }
            var camelot = aventure.getCommunautes().getFirst();
            camelot.setImage("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
            camelot.setImageCadrage(new CadrageImage(2, 20, 80));
            camelot.setTraitsDistinctifs("Remparts"); camelot.setCalamiteActuelle("Famine");
            camelot.setDirigeant(new Personnage("Arthur", "Roi"));
            camelot.ajouterIndividuNotable(new Personnage("Merlin", "Mage"));
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            UUID communauteId = entity.getCommunautes().getFirst().getId();
            UUID dirigeantId = entity.getCommunautes().getFirst().getDirigeant().getId();
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                assertEquals(4, restored.getCommunautes().size());
                restored.modifierPonderationCommunaute(communauteId, 3);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var saved = restored.getCommunautes().stream().filter(c -> communauteId.equals(c.getId())).findFirst().orElseThrow();
                assertEquals(camelot.getImage(), saved.getImage());
                assertEquals(new CadrageImage(2, 20, 80), saved.getImageCadrage());
                assertEquals(3, saved.getPonderation()); assertEquals("Village 0", saved.getDescription());
                assertEquals("Remparts", saved.getTraitsDistinctifs()); assertEquals("Famine", saved.getCalamiteActuelle());
                assertEquals(dirigeantId, saved.getDirigeant().getId());
                assertEquals("Merlin", saved.getIndividusNotables().getFirst().getNom());
                assertEquals(4L, session.createSelectionQuery("select count(c) from CommunauteEntity c", Long.class).getSingleResult());
                assertEquals(2L, session.createSelectionQuery("select count(p) from PersonnageEntity p", Long.class).getSingleResult());
                restored.modifierImageCommunaute(communauteId, saved.getImage(), new CadrageImage(3, 30, 70));
                session.merge(AventureMapper.toEntity(restored));
                session.flush();
                session.createNativeMutationQuery("update communaute set ponderation = null where id = :id").setParameter("id", communauteId).executeUpdate();
            });
            factory.inTransaction(session -> {
                assertEquals(1, session.find(CommunauteEntity.class, communauteId).getPonderation());
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var saved = restored.getCommunautes().stream().filter(c -> communauteId.equals(c.getId())).findFirst().orElseThrow();
                assertEquals(new CadrageImage(3, 30, 70), saved.getImageCadrage());
                restored.modifierImageCommunaute(communauteId, null, null);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> assertNull(session.find(CommunauteEntity.class, communauteId).getImage()));
        }
    }
}
