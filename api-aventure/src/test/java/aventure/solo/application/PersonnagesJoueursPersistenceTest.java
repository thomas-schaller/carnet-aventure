package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.CadrageImage;
import aventure.solo.value.SystemeJeu;
import aventure.solo.value.TailleCommunaute;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class PersonnagesJoueursPersistenceTest {
    private static final String IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";

    @Test
    void roundTripsBothListsAndCommunityLinksWithoutDeletingOrDuplicatingCharacters() {
        var configuration = new Configuration()
                .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:joueurs-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
            var arthur = new Personnage("Arthur", "Roi");
            arthur.setReferenceFiche(new ReferenceFiche(UUID.randomUUID(), SystemeJeu.DND_5E_2024, "http://fiches:8080"));
            arthur.setImage(IMAGE); arthur.setImageCadrage(new CadrageImage(2, 20, 80));
            arthur.setPonderation(3);
            arthur.ajouterHistorique("Couronnement"); arthur.ajouterObjetInventaire("Épée");
            aventure.ajouterGroupe(arthur);
            aventure.ajouterGroupe(new Personnage("Arthur", "Homonyme 1"));
            aventure.ajouterGroupe(new Personnage("Arthur", "Homonyme 2"));
            aventure.ajouterGroupe(new Personnage("Arthur", "Homonyme 3"));
            var communaute = new Communaute("Camelot", TailleCommunaute.values()[0]);
            var merlin = new Personnage("Merlin", "Mage");
            merlin.setReferenceFiche(new ReferenceFiche(UUID.randomUUID(), SystemeJeu.DND_5E_2024, "http://fiches:8080"));
            communaute.setDirigeant(merlin);
            aventure.ajouterGroupe(communaute);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            UUID id = entity.getId();
            UUID arthurId = entity.getPersonnages().getFirst().getId();
            var homonymeIds = entity.getPersonnages().subList(1, 4).stream().map(PersonnageEntity::getId).toList();
            UUID merlinId = entity.getCommunautes().getFirst().getDirigeant().getId();
            UUID communauteId = entity.getCommunautes().getFirst().getId();
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                restored.modifierTypePersonnage(arthurId, true);
                assertEquals(1, restored.getPersonnagesJoueurs().size());
                assertEquals(4, restored.getGroupes().size());
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                var joueur = restored.getPersonnagesJoueurs().getFirst();
                assertEquals(arthurId, joueur.getId());
                assertEquals(IMAGE, joueur.getImage());
                assertEquals(new CadrageImage(2, 20, 80), joueur.getImageCadrage());
                assertEquals("Couronnement", joueur.getHistorique());
                assertEquals(List.of("Épée"), joueur.getInventaire());
                assertEquals(3, joueur.getPonderation());
                restored.modifierFiche(arthurId, new FichePersonnage(SystemeJeu.DND_5E_2024, 2, Map.of("FORCE", 17), Map.of()));
                restored.modifierImagePersonnage(arthurId, IMAGE, new CadrageImage(3, 30, 70));
                restored.modifierTypePersonnage(merlinId, true);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                assertEquals(2, restored.getPersonnagesJoueurs().size());
                var mage = restored.getPersonnagesJoueurs().stream().filter(p -> merlinId.equals(p.getId())).findFirst().orElseThrow();
                var communauteRestituee = restored.getGroupes().stream().filter(Communaute.class::isInstance)
                        .map(Communaute.class::cast).findFirst().orElseThrow();
                assertEquals(communauteId, communauteRestituee.getId());
                assertSame(mage, communauteRestituee.getDirigeant());
                restored.modifierTypePersonnage(arthurId, false);
                restored.modifierTypePersonnage(merlinId, false);
                session.merge(AventureMapper.toEntity(restored));
            });
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, id));
                assertTrue(restored.getPersonnagesJoueurs().isEmpty());
                var attendus = new HashSet<>(homonymeIds); attendus.add(arthurId); attendus.add(merlinId);
                assertEquals(attendus, new HashSet<>(restored.getPersonnages().stream().map(Personnage::getId).toList()));
                var savedArthur = restored.getPersonnages().stream().filter(p -> arthurId.equals(p.getId())).findFirst().orElseThrow();
                assertNotNull(savedArthur.getReferenceFiche());
                assertTrue(savedArthur.getFiche().getCaracteristiques().isEmpty());
                assertEquals(new CadrageImage(3, 30, 70), savedArthur.getImageCadrage());
                assertEquals(3, savedArthur.getPonderation());
                assertEquals(5L, session.createSelectionQuery("select count(p) from PersonnageEntity p", Long.class).getSingleResult());
                assertEquals(1L, session.createSelectionQuery("select count(c) from CommunauteEntity c", Long.class).getSingleResult());
            });
        }
    }
}
