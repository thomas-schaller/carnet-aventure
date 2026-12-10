package aventure.solo.value;

/** Évaluation de la maîtrise de la situation par les PJ à la fin de la scène. */
public enum MaitriseScene {
    MAITRISEE(-1, "Situation maîtrisée"), HORS_CONTROLE(1, "Situation hors contrôle");
    private final int variation;
    private final String libelle;
    MaitriseScene(int variation, String libelle) { this.variation = variation; this.libelle = libelle; }
    public int ajuster(int chaos) { return Math.max(ChaosFactor.VALEUR_MIN, Math.min(ChaosFactor.VALEUR_MAX, chaos + variation)); }
    public String getLibelle() { return libelle; }
}
