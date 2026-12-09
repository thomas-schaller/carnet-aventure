package aventure.solo.model;

import java.util.Objects;

public class Groupe {
    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Groupe groupe = (Groupe) o;
        return Objects.equals(getNom(), groupe.getNom());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(getNom());
    }

    private final String nom;

    private  String description;

    public Groupe(String nom) {
        this.nom = nom;
    }
    public String getNom() {
        return nom;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
       this.description = description;
    }


}
