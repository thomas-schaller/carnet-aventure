package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.value.TailleCommunaute;
import aventure.solo.moteur.oracle.persistence.entity.*;
import aventure.solo.moteur.oracle.persistence.mapper.AventureMapper;
import org.hibernate.cfg.Configuration;
import aventure.solo.moteur.oracle.persistence.repository.SpringDataAventureRepository;
import aventure.solo.moteur.oracle.persistence.repository.JpaAventureRepository;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;

class PersonnagePersistenceTest {
    @Test
    void returnsTheGeneratedIdForNewCharactersEvenWithTheSameName() {
        var configuration = new Configuration()
                .addAnnotatedClass(EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:personnage-id-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            var aventure = new Aventure("Voyage", 5);
            var initial = new Personnage("Arthur", "");
            aventure.ajouterGroupe(initial);
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                var springData = org.mockito.Mockito.mock(SpringDataAventureRepository.class);
                org.mockito.Mockito.when(springData.save(org.mockito.ArgumentMatchers.any(AventureEntity.class)))
                        .thenAnswer(invocation -> session.merge(invocation.getArgument(0, AventureEntity.class)));
                var repo = new JpaAventureRepository(springData);
                var nouveau = new Personnage("Arthur", "");
                restored.ajouterGroupe(nouveau);
                repo.save(restored);
                assertNotNull(nouveau.getId());
                assertNotEquals(restored.getPersonnages().getFirst().getId(), nouveau.getId());
                session.flush();
                assertEquals(nouveau.getId(), session.find(PersonnageEntity.class, nouveau.getId()).getId());
            });
        }
    }

    @Test
    void savesInventoryAndInheritedDescriptionsIncludingCommunityMembers() {
        var configuration = new Configuration()
                .addAnnotatedClass(aventure.solo.moteur.oracle.persistence.entity.EntreeJournalEntity.class)
                .addAnnotatedClass(AventureEntity.class).addAnnotatedClass(SceneEntity.class)
                .addAnnotatedClass(ObjectifEntity.class).addAnnotatedClass(PersonnageEntity.class)
                .addAnnotatedClass(CommunauteEntity.class)
                .setProperty("hibernate.connection.url", "jdbc:h2:mem:personnage-" + UUID.randomUUID())
                .setProperty("hibernate.connection.driver_class", "org.h2.Driver")
                .setProperty("hibernate.hbm2ddl.auto", "create-drop");
        try (var factory = configuration.buildSessionFactory()) {
            Aventure aventure = new Aventure("Voyage", 5);
            Personnage personnage = new Personnage("Arthur", "Roi");
            personnage.setImage("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
            personnage.setImageCadrage(new aventure.solo.value.CadrageImage(2, 20, 80));
            personnage.setPonderation(3);
            personnage.ajouterHistorique("Couronnement");
            personnage.ajouterObjetInventaire("Potion");
            personnage.ajouterObjetInventaire("Épée");
            personnage.ajouterObjetInventaire("Potion");
            aventure.ajouterGroupe(personnage);
            Communaute communaute = new Communaute("Camelot", TailleCommunaute.values()[0]);
            communaute.setDescription("Une cité fortifiée");
            communaute.setDirigeant(new Personnage("Reine", "Dirigeante"));
            communaute.getDirigeant().ajouterObjetInventaire("Couronne");
            communaute.ajouterIndividuNotable(new Personnage("Merlin", "Mage"));
            aventure.ajouterGroupe(communaute);
            aventure.ajouterGroupe(new Communaute("Village", TailleCommunaute.values()[0]));
            var entity = AventureMapper.toEntity(aventure);
            factory.inTransaction(session -> session.persist(entity));
            factory.inTransaction(session -> {
                var restored = AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()));
                Personnage saved = (Personnage) restored.getGroupes().getFirst();
                assertEquals("Roi", saved.getDescription());
                assertEquals(3, saved.getPonderation());
                assertEquals(personnage.getImage(), saved.getImage());
                assertEquals(personnage.getImageCadrage(), saved.getImageCadrage());
                assertEquals("Couronnement", saved.getHistorique());
                assertEquals(List.of("Potion", "Épée", "Potion"), saved.getInventaire());
                Communaute community = (Communaute) restored.getGroupes().get(1);
                assertEquals("Une cité fortifiée", community.getDescription());
                assertEquals(List.of("Couronne"), community.getDirigeant().getInventaire());
                assertEquals("Merlin", community.getIndividusNotables().getFirst().getNom());
                assertNull(((Communaute) restored.getGroupes().get(2)).getDirigeant());
                session.find(AventureEntity.class, entity.getId()).getPersonnages().getFirst()
                        .getInventaire().removeFirst();
            });
            factory.inTransaction(session -> assertEquals(List.of("Épée", "Potion"),
                    AventureMapper.toDomain(session.find(AventureEntity.class, entity.getId()))
                            .getGroupes().stream().filter(Personnage.class::isInstance)
                            .map(Personnage.class::cast).findFirst().orElseThrow().getInventaire()));
        }
    }
}

