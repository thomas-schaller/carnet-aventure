package aventure.solo.model;

import java.util.ArrayList;
import java.util.List;

/**
 * Cette classe représente un personnage dans l'aventure. Un personnage est un type de groupe qui possède un historique des événements auxquels il a participé.
 */
public class Personnage extends Groupe{



    private boolean estJoueur = false;
    //l'historique du personnage dans l'aventure
    private final List<String> historique = new ArrayList<>();

    /** L'inventaire du personnage */
    private final List<String> inventaire = new ArrayList<>();

    public Personnage(String name, String description) {
        super(name);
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
        this.estJoueur = estJoueur;
    }
}
