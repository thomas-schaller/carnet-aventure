package aventure.solo.mapper;

import aventure.solo.dto.AventureDTO;
import aventure.solo.dto.ObjectifDTO;
import aventure.solo.dto.PersonnageDTO;
import aventure.solo.dto.SceneDTO;
import aventure.solo.model.Aventure;
import aventure.solo.model.Communaute;
import aventure.solo.value.TailleCommunaute;
import aventure.solo.model.Intrigue;
import aventure.solo.model.Personnage;
import aventure.solo.model.Scene;
import aventure.solo.value.StatutIntrigue;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class AventureMapperTest {

    private AventureMapper aventureMapper;

    @BeforeEach
    void setUp() throws Exception {
        AventureMapperImpl mapperImpl = new AventureMapperImpl();
        SceneMapper sceneMapper = new SceneMapperImpl();
        ObjectifMapper objectifMapper = new ObjectifMapperImpl();
        PersonnageMapper personnageMapper = new PersonnageMapperImpl();

        setField(mapperImpl, "sceneMapper", sceneMapper);
        setField(mapperImpl, "objectifMapper", objectifMapper);
        setField(mapperImpl, "personnageMapper", personnageMapper);
        var communauteMapper = new CommunauteMapperImpl();
        setField(communauteMapper, "personnageMapper", personnageMapper);
        setField(mapperImpl, "communauteMapper", communauteMapper);

        this.aventureMapper = mapperImpl;
    }

    private void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    @Test
    void testToDomain_withScenesObjectifsAndPersonnages() {
        AventureDTO dto = new AventureDTO();
        dto.setId(UUID.randomUUID().toString());
        dto.setTitre("La quête du Graal");
        dto.setSystemeJeu(aventure.solo.value.SystemeJeu.DND_5E_2024);
        dto.setNotes("Notes de test");

        SceneDTO sceneDTO = new SceneDTO();
        sceneDTO.setTitre("Scène 1");
        sceneDTO.setDescription("Description de la scène 1");
        sceneDTO.setNumeroScene(1);
        dto.setScenes(List.of(sceneDTO));

        ObjectifDTO objectifDTO = new ObjectifDTO();
        objectifDTO.setDescription("Trouver le Graal");
        objectifDTO.setStatut("ACTIVE");
        dto.setObjectifs(List.of(objectifDTO));

        PersonnageDTO personnageDTO = new PersonnageDTO();
        var fiche = new aventure.solo.dto.FichePersonnageDTO();
        fiche.setSystemeJeu(aventure.solo.value.SystemeJeu.DND_5E_2024);
        fiche.setCaracteristiques(java.util.Map.of("FORCE", 16));
        personnageDTO.setFiche(fiche);
        personnageDTO.setName("Arthur");
        personnageDTO.setDescription("Roi de Bretagne");
        personnageDTO.setHistorique("Couronné à Camelot");
        personnageDTO.setInventaire(List.of("Excalibur", "Couronne"));
        dto.setPersonnages(List.of(personnageDTO));

        Aventure aventure = aventureMapper.toDomain(dto);

        assertNotNull(aventure);
        assertEquals("La quête du Graal", aventure.getTitre());
        assertEquals("Notes de test", aventure.getNotes());
        assertEquals(UUID.fromString(dto.getId()), aventure.getId());

        // Vérification des scènes
        assertEquals(1, aventure.getScenes().size());
        Scene scene = aventure.getScenes().getFirst();
        assertEquals("Scène 1", scene.getTitre());
        assertEquals("Description de la scène 1", scene.getDescription());
        assertEquals(1, scene.getNumeroScene());

        // Vérification des objectifs
        assertEquals(1, aventure.getObjectifs().size());
        Intrigue intrigue = aventure.getObjectifs().getFirst();
        assertEquals("Trouver le Graal", intrigue.getDescription());
        assertEquals(StatutIntrigue.ACTIVE, intrigue.getStatut());

        // Vérification des personnages
        assertEquals(1, aventure.getGroupes().size());
        assertInstanceOf(Personnage.class, aventure.getGroupes().getFirst());
        Personnage pnj = (Personnage) aventure.getGroupes().getFirst();
        assertEquals("Arthur", pnj.getNom());
        assertEquals(dto.getSystemeJeu(), aventure.getSystemeJeu());
        assertEquals(16, pnj.getFiche().getCaracteristiques().get("FORCE"));
        assertEquals("Roi de Bretagne", pnj.getDescription());
        assertEquals("Couronné à Camelot", pnj.getHistorique());
        assertEquals(List.of("Excalibur", "Couronne"), pnj.getInventaire());
    }

    @Test
    void testToDTO_withScenesObjectifsAndPersonnages() {
        Aventure aventure = new Aventure("L'épopée de Silas", 5);
        UUID id = UUID.randomUUID();
        aventure.setId(id);
        aventure.setNotes("Notes épiques");

        Scene scene = new Scene("Réveil", "Silas se réveille sans souvenirs");
        scene.setNumeroScene(1);
        aventure.ajouterScene(scene);

        Intrigue intrigue = new Intrigue("Retrouver la mémoire");
        intrigue.setStatut(StatutIntrigue.ACTIVE);
        aventure.ajouterObjectif(intrigue);

        Personnage pnj = new Personnage("Silas", "Guerrier amnésique");
        pnj.ajouterHistorique("Rencontre avec l'aubergiste");
        pnj.ajouterObjetInventaire("Épée");
        aventure.ajouterGroupe(pnj);

        AventureDTO dto = aventureMapper.toDTO(aventure);

        assertNotNull(dto);
        assertEquals(id.toString(), dto.getId());
        assertEquals("L'épopée de Silas", dto.getTitre());
        assertEquals("Notes épiques", dto.getNotes());

        // Vérification des scènes
        assertNotNull(dto.getScenes());
        assertEquals(1, dto.getScenes().size());
        SceneDTO sceneDTO = dto.getScenes().getFirst();
        assertEquals("Réveil", sceneDTO.getTitre());
        assertEquals("Silas se réveille sans souvenirs", sceneDTO.getDescription());
        assertEquals(1, sceneDTO.getNumeroScene());

        // Vérification des objectifs
        assertNotNull(dto.getObjectifs());
        assertEquals(1, dto.getObjectifs().size());
        ObjectifDTO objectifDTO = dto.getObjectifs().getFirst();
        assertEquals("Retrouver la mémoire", objectifDTO.getDescription());
        assertEquals("ACTIVE", objectifDTO.getStatut());

        // Vérification des personnages
        assertNotNull(dto.getPersonnages());
        assertEquals(1, dto.getPersonnages().size());
        PersonnageDTO personnageDTO = dto.getPersonnages().getFirst();
        assertEquals("Silas", personnageDTO.getName());
        assertEquals("Guerrier amnésique", personnageDTO.getDescription());
        assertEquals("Rencontre avec l'aubergiste", personnageDTO.getHistorique());
        assertEquals(List.of("Épée"), personnageDTO.getInventaire());
    }

    @Test
    void apiCombinesBothListsAndRestoresTheirSeparationWithoutLosingPlayerData() {
        var domaine = new Aventure("Voyage", 5);
        domaine.setSystemeJeu(aventure.solo.value.SystemeJeu.DND_5E_2024);
        var pnj = new Personnage("Arthur", "PNJ"); pnj.setId(UUID.randomUUID());
        var pj = new Personnage("Arthur", "PJ"); pj.setId(UUID.randomUUID());
        pj.setFiche(new aventure.solo.model.FichePersonnage(aventure.solo.value.SystemeJeu.DND_5E_2024, 1, java.util.Map.of("FORCE", 16), java.util.Map.of()));
        pj.setPonderation(3); pj.ajouterObjetInventaire("Couronne"); pj.ajouterHistorique("Couronnement");
        pj.setEstJoueur(true);
        domaine.ajouterGroupe(pnj); domaine.ajouterGroupe(pj);
        var dto = aventureMapper.toDTO(domaine);
        assertEquals(2, dto.getPersonnages().size());
        assertEquals(1, dto.getPersonnages().stream().filter(PersonnageDTO::isEstJoueur).count());
        var restored = aventureMapper.toDomain(dto);
        assertEquals(1, restored.getGroupes().size());
        assertEquals(1, restored.getPersonnagesJoueurs().size());
        assertEquals(pnj.getId(), ((Personnage) restored.getGroupes().getFirst()).getId());
        var joueur = restored.getPersonnagesJoueurs().getFirst();
        assertEquals(pj.getId(), joueur.getId());
        assertEquals(16, joueur.getFiche().getCaracteristiques().get("FORCE"));
        assertEquals(3, joueur.getPonderation());
        assertEquals(List.of("Couronne"), joueur.getInventaire());
        assertEquals("Couronnement", joueur.getHistorique());
    }


    @Test
    void exposesCommunitiesAndTheirMembersSeparatelyFromCharacters() {
        var domaine = new Aventure("Voyage", 5);
        var communaute = new Communaute("Camelot", TailleCommunaute.VILLE);
        communaute.setId(UUID.randomUUID()); communaute.setPonderation(3);
        communaute.setDescription("Une cité fortifiée");
        communaute.setImage("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
        communaute.setImageCadrage(new aventure.solo.value.CadrageImage(2, 20, 80));
        communaute.setDirigeant(new Personnage("Arthur", "Roi"));
        communaute.ajouterIndividuNotable(new Personnage("Merlin", "Mage"));
        domaine.ajouterGroupe(communaute);
        var dto = aventureMapper.toDTO(domaine);
        assertTrue(dto.getPersonnages().isEmpty());
        assertEquals(1, dto.getCommunautes().size());
        var saved = dto.getCommunautes().getFirst();
        assertEquals(communaute.getId(), saved.getId()); assertEquals(3, saved.getPonderation());
        assertEquals(communaute.getImage(), saved.getImage()); assertEquals(communaute.getImageCadrage(), saved.getImageCadrage());
        assertEquals("Arthur", saved.getDirigeant().getName());
        assertEquals("Merlin", saved.getIndividusNotables().getFirst().getName());
        var restored = aventureMapper.toDomain(dto).getCommunautes().getFirst();
        assertEquals(saved.getId(), restored.getId()); assertEquals(3, restored.getPonderation());
        assertEquals(saved.getImage(), restored.getImage()); assertEquals(saved.getImageCadrage(), restored.getImageCadrage());
        assertEquals("Arthur", restored.getDirigeant().getNom());
        assertEquals("Merlin", restored.getIndividusNotables().getFirst().getNom());
    }

    @Test
    void exposesAllCommunityDetailsForReading() {
        var aventure = new Aventure("Voyage", 5);
        var communaute = new Communaute("Camelot", TailleCommunaute.VILLE);
        communaute.setTraitsDistinctifs(List.of("Tours", "Remparts"));
        communaute.setLieuxInteret(List.of("Château", "Marché"));
        communaute.setEstCelebrePour("Chevaliers"); communaute.setCalamiteActuelle("Famine");
        communaute.setValeurObjetLePlusCher(new java.math.BigDecimal("125.50"));
        var arthur = new Personnage("Arthur", "Roi"); arthur.setId(UUID.randomUUID());
        var merlin = new Personnage("Merlin", "Mage"); merlin.setId(UUID.randomUUID());
        communaute.setDirigeant(arthur); communaute.ajouterIndividuNotable(merlin);
        aventure.ajouterGroupe(communaute);
        var dto = aventureMapper.toDTO(aventure).getCommunautes().getFirst();
        assertEquals(communaute.getTraitsDistinctifs(), dto.getTraitsDistinctifs());
        assertEquals(communaute.getLieuxInteret(), dto.getLieuxInteret());
        assertEquals("Chevaliers", dto.getEstCelebrePour()); assertEquals("Famine", dto.getCalamiteActuelle());
        assertEquals(new java.math.BigDecimal("125.50"), dto.getValeurObjetLePlusCher());
        assertEquals(arthur.getId(), dto.getDirigeant().getId());
        assertEquals(merlin.getId(), dto.getIndividusNotables().getFirst().getId());
    }

}
