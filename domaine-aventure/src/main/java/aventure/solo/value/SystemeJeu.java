package aventure.solo.value;

/** Identifiants stables utilisés dans l'API et en base ; les catalogues viennent du gestionnaire. */
public enum SystemeJeu {
    ANNEAU_UNIQUE_V2("L’Anneau Unique — 2e édition"),
    DND_5E_2024("Dungeons & Dragons — 5e édition (2024)");

    private final String libelle;
    SystemeJeu(String libelle) { this.libelle = libelle; }
    public String getLibelle() { return libelle; }
}
