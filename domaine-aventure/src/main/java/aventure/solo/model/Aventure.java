package aventure.solo.model;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import aventure.solo.value.ChaosFactor;
import aventure.solo.value.SystemeJeu;

public class Aventure {
    private SystemeJeu systemeJeu;
    private UUID universId;

    public UUID getUniversId() { return universId; }
    public void setUniversId(UUID universId) { this.universId = universId; }

    public SystemeJeu getSystemeJeu() { return systemeJeu; }

    public void setSystemeJeu(SystemeJeu systemeJeu) {
        for (Groupe groupe : groupes) validerGroupe(groupe, systemeJeu);
        for (Personnage personnage : personnagesJoueurs) validerGroupe(personnage, systemeJeu);
        this.systemeJeu = systemeJeu;
    }

    public void validerFiches() {
        for (Groupe groupe : groupes) validerGroupe(groupe, systemeJeu);
        for (Personnage personnage : personnagesJoueurs) validerGroupe(personnage, systemeJeu);
    }

    private void validerGroupe(Groupe groupe, SystemeJeu systeme) {
        if (groupe instanceof Personnage personnage) {
            validerFiche(personnage.getFiche(), systeme);
            if (personnage.getReferenceFiche() != null
                    && !java.util.Objects.equals(personnage.getReferenceFiche().systemeJeu(), systeme))
                throw new IllegalArgumentException("La fiche doit utiliser le système de jeu de l’aventure.");
        }
        if (groupe instanceof Communaute communaute) {
            if (communaute.getDirigeant() != null) validerGroupe(communaute.getDirigeant(), systeme);
            communaute.getIndividusNotables().forEach(p -> validerGroupe(p, systeme));
        }
    }

    private void validerFiche(FichePersonnage fiche, SystemeJeu systeme) {
        if (fiche != null && !java.util.Objects.equals(fiche.getSystemeJeu(), systeme)) {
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
        var personnage = trouverPersonnage(personnageId);
        validerGroupe(personnage, systemeJeu);
        personnage.setEstJoueur(estJoueur);
        groupes.removeIf(g -> g instanceof Personnage p && memePersonnage(p, personnage));
        personnagesJoueurs.removeIf(p -> memePersonnage(p, personnage));
        if (estJoueur) ajouterPersonnageJoueur(personnage);
        else groupes.add(personnage);
    }

    public void modifierPonderationPersonnage(UUID personnageId, int ponderation) {
        var personnage = trouverPersonnage(personnageId);
        if (personnage.estJoueur()) {
            throw new IllegalArgumentException("Les personnages joueurs ne participent pas aux tirages de l’oracle et n’ont pas de pondération à modifier.");
        }
        personnage.setPonderation(ponderation);
    }

    public void modifierPonderationCommunaute(UUID communauteId, int ponderation) {
        trouverCommunaute(communauteId).setPonderation(ponderation);
    }

    public void modifierImageCommunaute(UUID communauteId, String image, aventure.solo.value.CadrageImage cadrage) {
        var communaute = trouverCommunaute(communauteId);
        communaute.setImage(image);
        communaute.setImageCadrage(image == null ? null : cadrage);
    }

    public void ajouterCommunaute(Communaute communaute, UUID dirigeantId, List<UUID> notablesIds) {
        communaute.valider();
        renseignerMembres(communaute, dirigeantId, notablesIds);
        ajouterGroupe(communaute);
    }

    public void modifierCommunaute(UUID communauteId, Communaute modification, UUID dirigeantId, List<UUID> notablesIds) {
        var existante = trouverCommunaute(communauteId);
        modification.valider();
        renseignerMembres(modification, dirigeantId, notablesIds);
        rattacherPersonnage(existante.getDirigeant());
        existante.getIndividusNotables().forEach(this::rattacherPersonnage);
        modification.setId(existante.getId());
        modification.setImage(existante.getImage());
        modification.setImageCadrage(existante.getImageCadrage());
        modification.setPonderation(existante.getPonderation());
        for (int i = 0; i < groupes.size(); i++) {
            if (groupes.get(i) == existante) { groupes.set(i, modification); return; }
        }
    }

    private void renseignerMembres(Communaute communaute, UUID dirigeantId, List<UUID> notablesIds) {
        var ids = notablesIds == null ? List.<UUID>of() : notablesIds;
        if (ids.stream().anyMatch(java.util.Objects::isNull) || new java.util.HashSet<>(ids).size() != ids.size()) {
            throw new IllegalArgumentException("Sélectionnez des individus notables distincts.");
        }
        var dirigeant = dirigeantId == null ? null : trouverPersonnage(dirigeantId);
        var notables = ids.stream().map(this::trouverPersonnage).toList();
        rattacherPersonnage(dirigeant);
        notables.forEach(this::rattacherPersonnage);
        communaute.setDirigeant(dirigeant);
        communaute.getIndividusNotables().clear();
        notables.forEach(communaute::ajouterIndividuNotable);
    }

    private void rattacherPersonnage(Personnage personnage) {
        if (personnage != null && getPersonnages().stream().noneMatch(p -> memePersonnage(p, personnage))) {
            ajouterGroupe(personnage);
        }
    }

    private Communaute trouverCommunaute(UUID communauteId) {
        return getCommunautes().stream().filter(c -> communauteId.equals(c.getId())).findFirst()
                .orElseThrow(() -> new NoSuchElementException("Communauté introuvable dans cette aventure."));
    }

    public void modifierPonderationIntrigue(UUID intrigueId, int ponderation) {
        trouverObjectif(intrigueId).setPonderation(ponderation);
    }

    public void modifierInformationsPersonnage(UUID personnageId, String operation, String texte) {
        var personnage = trouverPersonnage(personnageId);
        switch (operation) {
            case "NOM" -> personnage.nommer(texte);
            case "COULEUR" -> personnage.setCouleur(texte);
            case "DESCRIPTION" -> personnage.setDescription(texte);
            case "HISTORIQUE" -> personnage.ajouterHistorique(texte);
            case "INVENTAIRE" -> personnage.ajouterObjetInventaire(texte);
            default -> throw new IllegalArgumentException("Modification inconnue.");
        }
    }

    public void actualiserFiche(UUID personnageId, int niveau, java.util.Map<String, Integer> attributs, java.util.Map<String, Integer> competences) {
        var personnage = trouverPersonnage(personnageId);
        if (personnage.getFiche() == null) throw new IllegalArgumentException("Ce personnage n’a pas encore de fiche.");
        var actuelle = personnage.getFiche();
        if (!attributs.keySet().containsAll(actuelle.getCaracteristiques().keySet())
                || !competences.keySet().containsAll(actuelle.getCompetences().keySet())) {
            throw new IllegalArgumentException("Conservez les caractéristiques et compétences déjà renseignées.");
        }
        personnage.setFiche(actuelle.actualiser(niveau, attributs, competences));
    }

    private Personnage trouverPersonnage(UUID personnageId) {
        List<Personnage> personnages = new ArrayList<>(personnagesJoueurs);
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

    private final List<EntreeJournal> journal = new ArrayList<>();

    public List<EntreeJournal> getJournal() { return List.copyOf(journal); }

    public int getNumeroSceneEnPreparation() {
        return scenes.stream().mapToInt(Scene::getNumeroScene).max().orElse(0) + 1;
    }

    public void ajouterEntreeJournal(EntreeJournal entree) {
        if (entree == null || entree.numeroScene() != getNumeroSceneEnPreparation()) {
            throw new IllegalArgumentException("L’entrée doit concerner la scène en préparation.");
        }
        if (journal.stream().anyMatch(e -> e.id().equals(entree.id()))) {
            throw new IllegalArgumentException("Cette entrée existe déjà dans le journal.");
        }
        journal.add(entree);
    }

    /** Restauration de l’historique ; les entrées ne sont pas modifiées après leur ajout. */
    public void restaurerJournal(List<EntreeJournal> entrees) {
        if (!journal.isEmpty()) throw new IllegalStateException("Le journal est déjà chargé.");
        journal.addAll(List.copyOf(entrees));
    }

    private UUID id;
    private final String titre;
    private final List<Scene> scenes = new ArrayList<>();
    private final List<Intrigue> intrigues = new ArrayList<>();
    private final List<Groupe> groupes = new ArrayList<>() ;
    private final List<Personnage> personnagesJoueurs = new ArrayList<>() ;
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

    public void creerScene(Scene scene) {
        if (scene == null || scene.getMaitrise() == null) {
            throw new IllegalArgumentException("Indiquez le degré de maîtrise de la scène par les PJ.");
        }
        int avant = getChaosFactor();
        int apres = scene.getMaitrise().ajuster(avant);
        scene.setBilan(scene.getMaitrise(), avant, apres);
        ajouterScene(scene);
        chaosFactor = new ChaosFactor(apres);
    }

    public void ajouterScene(Scene scene) {
        scene.setNumeroScene(getNumeroSceneEnPreparation());
        this.scenes.add(scene);
    }

    public List<Groupe> getGroupes() {
        return groupes;
    }

    public List<Communaute> getCommunautes() {
        return groupes.stream().filter(Communaute.class::isInstance).map(Communaute.class::cast).toList();
    }

    public List<Personnage> getPersonnagesJoueurs() {
        return List.copyOf(personnagesJoueurs);
    }

    /** Vue réunissant les personnages des groupes et les personnages joueurs. */
    public List<Personnage> getPersonnages() {
        return java.util.stream.Stream.concat(
                groupes.stream().filter(Personnage.class::isInstance).map(Personnage.class::cast),
                personnagesJoueurs.stream()).toList();
    }

    private boolean memePersonnage(Personnage a, Personnage b) {
        return a == b || (a.getId() != null && a.getId().equals(b.getId()));
    }

    private void ajouterPersonnageJoueur(Personnage personnage) {
        if (personnagesJoueurs.stream().noneMatch(p -> memePersonnage(p, personnage))) {
            personnagesJoueurs.add(personnage);
        }
    }

    public void ajouterGroupe(Groupe groupe) {
        validerGroupe(groupe, systemeJeu);
        if (groupe instanceof Personnage personnage && personnage.estJoueur()) {
            groupes.removeIf(g -> g instanceof Personnage p && memePersonnage(p, personnage));
            ajouterPersonnageJoueur(personnage);
            return;
        }
        if (groupe instanceof Communaute communaute) {
            if (communaute.getDirigeant() != null && communaute.getDirigeant().estJoueur()) {
                ajouterPersonnageJoueur(communaute.getDirigeant());
            }
            communaute.getIndividusNotables().stream().filter(Personnage::estJoueur).forEach(this::ajouterPersonnageJoueur);
        }
        AtomicInteger nbSame= new AtomicInteger();
        this.getGroupes().forEach(groupeExistant -> {
            boolean identique = groupeExistant instanceof Personnage existant && groupe instanceof Personnage nouveau
                    ? memePersonnage(existant, nouveau)
                    : groupeExistant instanceof Communaute existante && groupe instanceof Communaute nouvelle
                        ? existante == nouvelle || (existante.getId() != null && existante.getId().equals(nouvelle.getId()))
                        : groupeExistant.equals(groupe);
            if (identique) nbSame.getAndIncrement();
        });
        if (nbSame.get() <3)
        {
            this.getGroupes().add(groupe);
        }
    }

    public List<Intrigue> getObjectifs() {
        return this.intrigues;
    }

    public void modifierObjectif(UUID objectifId, String description, aventure.solo.value.StatutIntrigue statut) {
        trouverObjectif(objectifId).modifier(description, statut);
    }

    private Intrigue trouverObjectif(UUID objectifId) {
        return intrigues.stream().filter(i -> objectifId.equals(i.getId())).findFirst()
                .orElseThrow(() -> new NoSuchElementException("Intrigue introuvable dans cette aventure."));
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
