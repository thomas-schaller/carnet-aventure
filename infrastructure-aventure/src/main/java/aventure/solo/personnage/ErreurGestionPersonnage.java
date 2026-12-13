package aventure.solo.personnage;

public class ErreurGestionPersonnage extends RuntimeException {
    private final int statut;
    private final String corps;
    public ErreurGestionPersonnage(int statut, String corps) {
        super("Le gestionnaire de personnages a renvoyé une erreur (" + statut + ").");
        this.statut = statut; this.corps = corps;
    }
    public int getStatut() { return statut; }
    public String getCorps() { return corps; }
}
