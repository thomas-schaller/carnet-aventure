package aventure.solo.model;

import java.util.ArrayList;
import java.util.List;

import aventure.solo.value.TailleCommunaute;

public class Communaute extends Groupe{
    private int ponderation = 1;

    public int getPonderation() { return ponderation; }
    public void setPonderation(int ponderation) {
        if (ponderation < 1 || ponderation > 3) throw new IllegalArgumentException("La pondération doit être comprise entre 1 et 3.");
        this.ponderation = ponderation;
    }

    public void valider() {
        if (getNom() == null || getNom().isBlank() || getNom().length() > 255) {
            throw new IllegalArgumentException("Le nom de la communauté est obligatoire et limité à 255 caractères.");
        }
        if (taille == null) throw new IllegalArgumentException("La taille de la communauté est obligatoire.");
        if (getDescription() != null && getDescription().length() > 2000) {
            throw new IllegalArgumentException("La description de la communauté est limitée à 2 000 caractères.");
        }
    }

    private java.util.UUID id;
    public java.util.UUID getId() { return id; }
    public void setId(java.util.UUID id) { this.id = id; }
        private final TailleCommunaute taille;
    private Personnage dirigeant;
    private final List<Personnage> individusNotables = new ArrayList<>();
    private String calamiteActuelle;
    private String traitsDistinctifs;
    private String estCelebrePour;
    private String lieuxInteret;



    public TailleCommunaute getTaille() {
        return taille;
    }

    public Communaute(String nom, TailleCommunaute taille) {
       super(nom);
        this.taille = taille;
    }

    public Personnage getDirigeant() {
        return dirigeant;
    }

    public void setDirigeant(Personnage dirigeant) {
        this.dirigeant = dirigeant;
    }

    public List<Personnage> getIndividusNotables() {
        return individusNotables;
    }

    public void ajouterIndividuNotable(Personnage individuNotable) {
        this.individusNotables.add(individuNotable);
    }

    public String getCalamiteActuelle() {
        return calamiteActuelle;
    }

    public void setCalamiteActuelle(String calamiteActuelle) {
        this.calamiteActuelle = calamiteActuelle;
    }

    public String getTraitsDistinctifs() {
        return traitsDistinctifs;
    }

    public void setTraitsDistinctifs(String traitsDistinctifs) {
        this.traitsDistinctifs = traitsDistinctifs;
    }

    public String getEstCelebrePour() {
        return estCelebrePour;
    }

    public void setEstCelebrePour(String estCelebrePour) {
        this.estCelebrePour = estCelebrePour;
    }

    public String getLieuxInteret() {
        return lieuxInteret;
    }

    public void setLieuxInteret(String lieuxInteret) {
        this.lieuxInteret = lieuxInteret;
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        return super.equals(o);
    }

}
