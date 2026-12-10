package aventure.solo.moteur.oracle.persistence.mapper;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.persistence.entity.*;

import java.util.ArrayList;

/**
 * Classe de conversion entre les objets du modele métier et les entités en base de données
 */
public class AventureMapper {
    public static AventureEntity toEntity(Aventure aventure) {

        aventure.validerFiches();
        AventureEntity entity = new AventureEntity();
        entity.setSystemeJeu(aventure.getSystemeJeu());
        entity.setId(aventure.getId());
        entity.setTitre(aventure.getTitre());
        entity.setChaosFactor(aventure.getChaosFactor());
        entity.setNotes(aventure.getNotes());
        entity.setJournal(new ArrayList<>(aventure.getJournal().stream()
                .map(EntreeJournalEntity::new).toList()));

        entity.setScenes( new ArrayList<>(
                aventure.getScenes().stream()
                        .map(scene -> toEntity(scene, entity))
                        .toList())
        );

        entity.setObjectifs(new ArrayList<>(
                aventure.getObjectifs().stream()
                        .map(o -> toEntity(o, entity))
                        .toList())
        );

        var listePersonnages = aventure.getPersonnages();
        entity.setPersonnages(
                new ArrayList<>(listePersonnages.stream()
                        .map( p -> toEntity(p, entity))
                        .toList())
        );

        java.util.Map<java.util.UUID, PersonnageEntity> personnages = new java.util.HashMap<>();
        entity.getPersonnages().forEach(p -> { if (p.getId() != null) personnages.put(p.getId(), p); });
        java.util.Map<Personnage, PersonnageEntity> sansId = new java.util.IdentityHashMap<>();
        for (int i = 0; i < listePersonnages.size(); i++) {
            sansId.put(listePersonnages.get(i), entity.getPersonnages().get(i));
        }
        java.util.function.Function<Personnage, PersonnageEntity> membre = p -> {
            if (p == null) return null;
            if (p.getId() != null) return personnages.computeIfAbsent(p.getId(), id -> toEntity(p, null));
            return sansId.computeIfAbsent(p, cle -> toEntity(p, null));
        };
        entity.setCommunautes(
                new ArrayList<>(aventure.getGroupes().stream()
                        .filter(Communaute.class::isInstance)
                        .map(Communaute.class::cast)
                        .map(c -> toEntity(c,entity,membre))
                        .toList())
        );
        return entity;
    }

    public static ObjectifEntity toEntity(Intrigue intrigue, AventureEntity aventureEntity) {

        ObjectifEntity entity = new ObjectifEntity();
        entity.setId(intrigue.getId());
        entity.setPonderation(intrigue.getPonderation());
        entity.setDescription(intrigue.getDescription());
        entity.setStatut(intrigue.getStatut());
        entity.setAventure(aventureEntity);
        return entity;
    }

    public static PersonnageEntity toEntity(Personnage personnage, AventureEntity aventureEntity) {

        if (personnage == null) return null;
        PersonnageEntity entity = new PersonnageEntity();
        entity.setId(personnage.getId());
        entity.setPonderation(personnage.getPonderation());
        entity.setImage(personnage.getImage());
        entity.setImageZoom(personnage.getImageCadrage().zoom());
        entity.setImageX(personnage.getImageCadrage().x());
        entity.setImageY(personnage.getImageCadrage().y());
        entity.setEstJoueur(personnage.estJoueur());
        entity.setFiche(toEntity(personnage.getFiche()));
        entity.setName(personnage.getNom());
        entity.setDescription(personnage.getDescription());
        entity.setHistorique(new ArrayList<>(personnage.getAllHistorique()));
        entity.setInventaire(new ArrayList<>(personnage.getInventaire()));
        entity.setAventure(aventureEntity);
        return entity;
    }

    public static CommunauteEntity toEntity(Communaute communaute, AventureEntity aventureEntity) {

        return toEntity(communaute, aventureEntity, p -> toEntity(p, null));
    }

    private static CommunauteEntity toEntity(Communaute communaute, AventureEntity aventureEntity,
                                            java.util.function.Function<Personnage, PersonnageEntity> membre) {
        CommunauteEntity entity = new CommunauteEntity();
        entity.setId(communaute.getId());
        entity.setPonderation(communaute.getPonderation());
        entity.setImage(communaute.getImage());
        entity.setImageZoom(communaute.getImageCadrage().zoom());
        entity.setImageX(communaute.getImageCadrage().x());
        entity.setImageY(communaute.getImageCadrage().y());
        entity.setNom(communaute.getNom());
        entity.setDescription(communaute.getDescription());
        entity.setTaille(communaute.getTaille());
        entity.setCalamiteActuelle(communaute.getCalamiteActuelle());
        entity.setEstCelebrePour(communaute.getEstCelebrePour());
        entity.setLieuxInteret(communaute.getLieuxInteret());
        entity.setTraitsDistinctifs(communaute.getTraitsDistinctifs());
        entity.setValeurObjetLePlusCher(communaute.getValeurObjetLePlusCher());
        entity.setDirigeant(membre.apply(communaute.getDirigeant()));
        entity.setIndividusNotables(
                communaute.getIndividusNotables().stream()
                        .map(membre).toList()
        );
        entity.setAventure(aventureEntity);
        return entity;
    }

    public static SceneEntity toEntity(Scene scene, AventureEntity aventureEntity) {
        SceneEntity entity = new SceneEntity();
        entity.setId(scene.getId());
        entity.setAventure(aventureEntity);
        entity.setTitre(scene.getTitre());
        entity.setDescription(scene.getDescription());
        entity.setNumero(scene.getNumeroScene());
        entity.setMaitrise(scene.getMaitrise());
        entity.setChaosAvant(scene.getChaosAvant()); entity.setChaosApres(scene.getChaosApres());
        return entity;
    }

    public static Aventure toDomain(AventureEntity entity) {

        Aventure aventure = new Aventure( entity.getTitre(), entity.getChaosFactor());
        aventure.setSystemeJeu(entity.getSystemeJeu());
        aventure.setId(entity.getId());
        aventure.setNotes(entity.getNotes());

        entity.getScenes().forEach(s ->
                aventure.getScenes().add(toDomain(s))
        );

        entity.getObjectifs().forEach(o ->
                aventure.ajouterObjectif(toDomain(o))
        );

        java.util.Map<java.util.UUID, Personnage> personnages = new java.util.HashMap<>();
        java.util.Map<PersonnageEntity, Personnage> sansId = new java.util.IdentityHashMap<>();
        java.util.function.Function<PersonnageEntity, Personnage> membre = p -> {
            if (p == null) return null;
            if (p.getId() == null) return sansId.computeIfAbsent(p, cle -> toDomain(p));
            return personnages.computeIfAbsent(p.getId(), id -> toDomain(p));
        };
        aventure.restaurerJournal(entity.getJournal().stream().map(EntreeJournalEntity::toDomain).toList());
        entity.getPersonnages().forEach(p -> aventure.ajouterGroupe(membre.apply(p)));
        entity.getCommunautes().forEach(c -> aventure.ajouterGroupe(toDomain(c, membre)));
        return aventure;
    }

    public static Intrigue toDomain(ObjectifEntity entity) {
        Intrigue intrigue = new Intrigue(entity.getDescription());
        intrigue.setId(entity.getId());
        intrigue.setPonderation(entity.getPonderation());
        intrigue.setStatut(entity.getStatut());
        return intrigue;
    }

    public static Scene toDomain(SceneEntity entity) {
        Scene scene = new Scene(entity.getTitre(),entity.getDescription());
        scene.setId(entity.getId());
        scene.setNumeroScene(entity.getNumero());
        scene.setMaitrise(entity.getMaitrise());
        if (entity.getMaitrise() != null && entity.getChaosAvant() != null && entity.getChaosApres() != null) {
            scene.setBilan(entity.getMaitrise(), entity.getChaosAvant(), entity.getChaosApres());
        }
        return scene;
    }

    public static FichePersonnageEntity toEntity(FichePersonnage fiche) {
        if (fiche == null) return null;
        var entity = new FichePersonnageEntity();
        entity.setCreation(fiche.getCreation());
        entity.setCreationValidee(fiche.isCreationValidee());
        entity.setProgression(fiche.isProgression());
        entity.setSystemeJeu(fiche.getSystemeJeu());
        entity.setNiveau(fiche.getNiveau());
        entity.setCaracteristiques(new java.util.LinkedHashMap<>(fiche.getCaracteristiques()));
        entity.setCompetences(new java.util.LinkedHashMap<>(fiche.getCompetences()));
        return entity;
    }

    public static FichePersonnage toDomain(FichePersonnageEntity entity) {
        return entity == null ? null : new FichePersonnage(entity.getSystemeJeu(), entity.getNiveau(),
                entity.getCaracteristiques(), entity.getCompetences(), entity.getCreation(), entity.isCreationValidee(), entity.isProgression());
    }

    public static Personnage toDomain(PersonnageEntity entity){
        if (entity == null) return null;
        Personnage personnage = new Personnage(entity.getName(), entity.getDescription());
        personnage.setId(entity.getId());
        personnage.setPonderation(entity.getPonderation());
        personnage.setImage(entity.getImage());
        personnage.setImageCadrage(new aventure.solo.value.CadrageImage(
                entity.getImageZoom() == null ? 1 : entity.getImageZoom(),
                entity.getImageX() == null ? 50 : entity.getImageX(),
                entity.getImageY() == null ? 50 : entity.getImageY()));
        personnage.setFiche(toDomain(entity.getFiche()));
        // Les anciens PJ sans fiche sont relus comme PNJ pour respecter le nouvel invariant.
        personnage.setEstJoueur(entity.isEstJoueur() && personnage.getFiche() != null);
        entity.getHistorique().forEach(personnage::ajouterHistorique);
        entity.getInventaire().forEach(personnage::ajouterObjetInventaire);
        return personnage;
    }
    public static Communaute toDomain(CommunauteEntity entity){
        return toDomain(entity, AventureMapper::toDomain);
    }

    private static Communaute toDomain(CommunauteEntity entity,
                                       java.util.function.Function<PersonnageEntity, Personnage> membre) {
        Communaute communaute = new Communaute(entity.getNom(),entity.getTaille());
        communaute.setId(entity.getId());
        communaute.setPonderation(entity.getPonderation());
        communaute.setImage(entity.getImage());
        communaute.setImageCadrage(new aventure.solo.value.CadrageImage(
                entity.getImageZoom() == null ? 1 : entity.getImageZoom(),
                entity.getImageX() == null ? 50 : entity.getImageX(),
                entity.getImageY() == null ? 50 : entity.getImageY()));
        communaute.setDescription(entity.getDescription());
        communaute.setTraitsDistinctifs(entity.getTraitsDistinctifs());
        communaute.setValeurObjetLePlusCher(entity.getValeurObjetLePlusCher());
        communaute.setLieuxInteret(entity.getLieuxInteret());
        communaute.setEstCelebrePour(entity.getEstCelebrePour());
        communaute.setDirigeant(membre.apply(entity.getDirigeant()));
        entity.getIndividusNotables().forEach(i -> communaute.ajouterIndividuNotable(membre.apply(i)));
        communaute.setCalamiteActuelle(entity.getCalamiteActuelle());
        return communaute;
    }

}
