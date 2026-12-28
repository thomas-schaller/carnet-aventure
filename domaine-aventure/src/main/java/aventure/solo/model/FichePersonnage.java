package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import java.util.Map;
import java.util.List;
import aventure.solo.model.creation.ChoixCreation;

/** Vue immuable de lecture. Les règles et la validation de création appartiennent au gestionnaire. */
public final class FichePersonnage {
    private Map<String, Integer> deriveesExternes;
    private final Long versionExterne;
    public Long getVersionExterne() { return versionExterne; }
    private FichePersonnage(SystemeJeu systeme, int niveau, Map<String, Integer> attributs,
                            Map<String, Integer> competences, Map<String, Integer> derivees, boolean finalisee, Long version) {
        this.versionExterne = version;
        this.systemeJeu = systeme; this.niveau = niveau;
        this.caracteristiques = Map.copyOf(attributs); this.competences = Map.copyOf(competences);
        this.deriveesExternes = Map.copyOf(derivees); this.creation = null;
        this.creationValidee = finalisee; this.progression = false;
    }
    public static FichePersonnage lectureExterne(SystemeJeu systeme, int niveau, Map<String, Integer> attributs,
            Map<String, Integer> competences, Map<String, Integer> derivees, boolean finalisee) {
        return new FichePersonnage(systeme, niveau, attributs, competences, derivees, finalisee, null);
    }
    public static FichePersonnage lectureExterne(SystemeJeu systeme, int niveau, Map<String, Integer> attributs,
            Map<String, Integer> competences, Map<String, Integer> derivees, boolean finalisee, Long version) {
        return new FichePersonnage(systeme, niveau, attributs, competences, derivees, finalisee, version);
    }
    private final ChoixCreation creation;
    private final boolean creationValidee;
    private final boolean progression;
    private final SystemeJeu systemeJeu;
    private final int niveau;
    private final Map<String, Integer> caracteristiques;
    private final Map<String, Integer> competences;

    public FichePersonnage(SystemeJeu systemeJeu, int niveau,
                           Map<String, Integer> caracteristiques, Map<String, Integer> competences) {
        this(systemeJeu, niveau, caracteristiques, competences, null, false);
    }

    public FichePersonnage(SystemeJeu systemeJeu, int niveau, Map<String, Integer> caracteristiques,
                           Map<String, Integer> competences, ChoixCreation creation, boolean creationValidee) {
        this(systemeJeu, niveau, caracteristiques, competences, creation, creationValidee, false);
    }

    public FichePersonnage(SystemeJeu systemeJeu, int niveau, Map<String, Integer> caracteristiques,
                           Map<String, Integer> competences, ChoixCreation creation, boolean creationValidee, boolean progression) {
        this.versionExterne = null;
        this.progression = progression;
        if (systemeJeu == null) throw new IllegalArgumentException("Le système de jeu de la fiche est obligatoire.");
        if (niveau < 1) throw new IllegalArgumentException("Niveau invalide.");
        if (caracteristiques == null || competences == null)
            throw new IllegalArgumentException("Les données de fiche doivent être renseignées (même vides).");
        this.creation = creation;
        this.creationValidee = creationValidee;
        this.systemeJeu = systemeJeu;
        this.niveau = niveau;
        this.caracteristiques = Map.copyOf(caracteristiques);
        this.competences = Map.copyOf(competences);
    }

    public FichePersonnage actualiser(int niveau, Map<String, Integer> attributs, Map<String, Integer> competences) {
        return new FichePersonnage(systemeJeu, niveau, attributs, competences, creation, creationValidee, true);
    }

    public ChoixCreation getCreation() { return creation; }
    public boolean isCreationValidee() { return creationValidee; }
    public String getClasse() { return creation == null ? null : creation.choix("classe"); }
    public List<String> getErreursCreation() { return List.of(); }
    public Map<String, Integer> getValeursDerivees() { return deriveesExternes == null ? Map.of() : deriveesExternes; }

    public SystemeJeu getSystemeJeu() { return systemeJeu; }
    public int getNiveau() { return niveau; }
    public Map<String, Integer> getCaracteristiques() { return caracteristiques; }
    public Map<String, Integer> getCompetences() { return competences; }
}

