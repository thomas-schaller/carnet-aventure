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
    private List<String> traitsDistinctifs = List.of();
    private String estCelebrePour;
    private List<String> lieuxInteret = List.of();
    private java.math.BigDecimal valeurObjetLePlusCher;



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
        this.calamiteActuelle = texte(calamiteActuelle);
    }

    public List<String> getTraitsDistinctifs() {
        return traitsDistinctifs;
    }

    public void setTraitsDistinctifs(List<String> traitsDistinctifs) {
        this.traitsDistinctifs = normaliserListe(traitsDistinctifs);
    }

    public String getEstCelebrePour() {
        return estCelebrePour;
    }

    public void setEstCelebrePour(String estCelebrePour) {
        this.estCelebrePour = texte(estCelebrePour);
    }

    public List<String> getLieuxInteret() {
        return lieuxInteret;
    }

    public void setLieuxInteret(List<String> lieuxInteret) {
        this.lieuxInteret = normaliserListe(lieuxInteret);
    }

    public java.math.BigDecimal getValeurObjetLePlusCher() { return valeurObjetLePlusCher; }

    public void setValeurObjetLePlusCher(java.math.BigDecimal valeur) {
        if (valeur != null) {
            try {
                valeur = valeur.setScale(2, java.math.RoundingMode.UNNECESSARY);
                if (valeur.signum() < 0 || valeur.precision() > 19) throw new ArithmeticException();
            } catch (ArithmeticException exception) {
                throw new IllegalArgumentException("La valeur en PO doit être positive ou nulle, avec au plus deux décimales.");
            }
        }
        valeurObjetLePlusCher = valeur;
    }

    private static String texte(String valeur) {
        if (valeur != null && valeur.length() > 2000) throw new IllegalArgumentException("Les informations de communauté sont limitées à 2 000 caractères par champ.");
        return valeur == null ? null : valeur.trim();
    }

    private static List<String> normaliserListe(List<String> valeurs) {
        if (valeurs == null) return List.of();
        return valeurs.stream().map(v -> {
            if (v == null || v.isBlank()) throw new IllegalArgumentException("Les éléments d’une liste ne doivent pas être vides.");
            return texte(v);
        }).toList();
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        return super.equals(o);
    }

}
