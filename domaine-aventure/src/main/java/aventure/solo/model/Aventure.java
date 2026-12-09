package aventure.solo.model;

import aventure.solo.value.ChaosFactor;
import aventure.solo.value.SystemeJeu;
import java.util.NoSuchElementException;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

public class Aventure {
    private SystemeJeu systemeJeu;

    public SystemeJeu getSystemeJeu() { return systemeJeu; }

    public void setSystemeJeu(SystemeJeu systemeJeu) {
        for (Groupe groupe : groupes) validerGroupe(groupe, systemeJeu);
        this.systemeJeu = systemeJeu;
    }

    public void validerFiches() {
        for (Groupe groupe : groupes) validerGroupe(groupe, systemeJeu);
    }

    private void validerGroupe(Groupe groupe, SystemeJeu systeme) {
        if (groupe instanceof Personnage personnage) validerFiche(personnage.getFiche(), systeme);
        if (groupe instanceof Communaute communaute) {
            if (communaute.getDirigeant() != null) validerGroupe(communaute.getDirigeant(), systeme);
            communaute.getIndividusNotables().forEach(p -> validerGroupe(p, systeme));
        }
    }

    private void validerFiche(FichePersonnage fiche, SystemeJeu systeme) {
        if (fiche != null && fiche.getSystemeJeu() != systeme) {
            throw new IllegalArgumentException("La fiche doit utiliser le système de jeu de l’aventure.");
        }
    }

    public void modifierFiche(UUID personnageId, FichePersonnage fiche) {
        validerFiche(fiche, systemeJeu);
        trouverPersonnage(personnageId).setFiche(fiche);
    }

    public void modifierImagePersonnage(UUID personnageId, String image) {
        modifierImagePersonnage(personnageId, image, null);
    }

    public void modifierImagePersonnage(UUID personnageId, String image, aventure.solo.value.CadrageImage cadrage) {
        var personnage = trouverPersonnage(personnageId);
        personnage.setImage(image);
        personnage.setImageCadrage(image == null ? null : cadrage);
    }

    public void modifierTypePersonnage(UUID personnageId, boolean estJoueur) {
        trouverPersonnage(personnageId).setEstJoueur(estJoueur);
    }

    private Personnage trouverPersonnage(UUID personnageId) {
        List<Personnage> personnages = new ArrayList<>();
        for (Groupe groupe : groupes) {
            if (groupe instanceof Personnage p) personnages.add(p);
            if (groupe instanceof Communaute communaute) {
                if (communaute.getDirigeant() != null) personnages.add(communaute.getDirigeant());
                personnages.addAll(communaute.getIndividusNotables());
            }
        }
        return personnages.stream().filter(p -> personnageId.equals(p.getId()))
                .findFirst().orElseThrow(() -> new NoSuchElementException("Personnage introuvable dans cette aventure."));
    }

    private UUID id;
    private final String titre;
    private final List<Scene> scenes = new ArrayList<>();
    private final List<Intrigue> intrigues = new ArrayList<>();
    private final List<Groupe> groupes = new ArrayList<>() ;
    String notes;
    private ChaosFactor chaosFactor;
    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }



    public Aventure(String titre,int valeurChaos) {

        this.titre = titre;
        chaosFactor = new ChaosFactor(valeurChaos);
    }

    public String getTitre() {
        return titre;
    }



    public int getChaosFactor() {
        return chaosFactor.getValeur();
    }

    public Aventure augmenterChaos()
    {
        chaosFactor = chaosFactor.incrementer();
        return this;
    }

    public Aventure diminuerChaos()
    {
        chaosFactor = chaosFactor.decrementer();
        return this;
    }


    public List<Scene> getScenes() {
        return scenes;
    }

    public void ajouterScene(Scene scene) {
        if (!this.scenes.isEmpty()) {
            scene.setNumeroScene(this.scenes.size() + 1);
        }
        this.scenes.add(scene);
    }

    public List<Groupe> getGroupes() {
        return groupes;
    }

    public void ajouterGroupe(Groupe groupe) {
        validerGroupe(groupe, systemeJeu);
        AtomicInteger nbSame= new AtomicInteger();
        this.getGroupes().forEach(groupeExistant -> {if(groupeExistant.equals(groupe)){ nbSame.getAndIncrement();}});
        if (nbSame.get() <3)
        {
            this.getGroupes().add(groupe);
        }
    }

    public List<Intrigue> getObjectifs() {
        return this.intrigues;
    }

    public void ajouterObjectif(Intrigue o) {
        this.intrigues.add(o);
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

}
