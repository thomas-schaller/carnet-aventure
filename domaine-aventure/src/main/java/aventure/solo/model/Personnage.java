package aventure.solo.model;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Cette classe représente un personnage dans l'aventure. Un personnage est un type de groupe qui possède un historique des événements auxquels il a participé.
 */
public class Personnage extends Groupe{



    private String couleur;
    public String getCouleur() { return couleur; }
    public void setCouleur(String couleur) {
        if (couleur != null && !couleur.isBlank() && !couleur.matches("#[0-9a-fA-F]{6}"))
            throw new IllegalArgumentException("Choisissez une couleur hexadécimale valide.");
        this.couleur = couleur == null || couleur.isBlank() ? null : couleur;
    }
    public void nommer(String nom) {
        if (nom != null && nom.trim().length() > 255) throw new IllegalArgumentException("Le nom est limité à 255 caractères.");
        renommer(nom == null || nom.isBlank() ? "Inconnu" : nom.trim());
    }
    private UUID id;
    private int ponderation = 1;

    public int getPonderation() { return ponderation; }
    public void setPonderation(int ponderation) {
        if (ponderation < 1 || ponderation > 3) {
            throw new IllegalArgumentException("La pondération doit être comprise entre 1 et 3.");
        }
        this.ponderation = ponderation;
    }

    private ReferenceFiche referenceFiche;
    public ReferenceFiche getReferenceFiche() { return referenceFiche; }
    public void setReferenceFiche(ReferenceFiche reference) {
        if (estJoueur && reference == null) throw new IllegalArgumentException("Passez le personnage en non-joueur avant de détacher sa fiche.");
        this.referenceFiche = reference;
        this.fiche = reference == null ? null : FichePersonnage.lectureExterne(reference.systemeJeu(), 1,
                java.util.Map.of(), java.util.Map.of(), java.util.Map.of(), false);
    }
    private FichePersonnage fiche;
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public FichePersonnage getFiche() { return fiche; }
    public void setFiche(FichePersonnage fiche) {
        if (estJoueur && fiche == null) {
            throw new IllegalArgumentException("Passez le personnage en non-joueur avant de supprimer sa fiche.");
        }
        this.fiche = fiche;
    }

    private boolean estJoueur = false;
    //l'historique du personnage dans l'aventure
    private final List<String> historique = new ArrayList<>();

    /** L'inventaire du personnage */
    private final List<String> inventaire = new ArrayList<>();

    public Personnage(String name, String description) {
        super(name);
        nommer(name);
        setDescription(description);
    }

    public String getHistorique() {
        return String.join("\n", historique);
    }

    public List<String> getAllHistorique() {
        return historique;
    }
    public void ajouterHistorique(String event) {
        this.historique.add(event);
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        return super.equals(o);
    }

    @Override
    public int hashCode() {
        return super.hashCode();
    }

    public List<String> getInventaire() {
        return inventaire;
    }

    public void ajouterObjetInventaire(String objet) {
        this.inventaire.add(objet);
    }

    public void retirerObjetInventaire(String objet) {
        this.inventaire.remove(objet);
    }

    public boolean estJoueur() {
        return estJoueur;
    }

    public void setEstJoueur(boolean estJoueur) {
        if (estJoueur && fiche == null) {
            throw new IllegalArgumentException("Un personnage joueur doit posséder une fiche de personnage.");
        }
        this.estJoueur = estJoueur;
    }
}
