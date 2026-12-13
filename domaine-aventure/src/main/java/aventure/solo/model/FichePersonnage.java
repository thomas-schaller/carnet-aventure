package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import java.util.Map;
import java.util.List;
import aventure.solo.model.creation.ChoixCreation;
import aventure.solo.model.creation.ReglesCreation;

/** Fiche immuable avec choix de création et résultats calculés.
 * Les anciennes fiches restent des brouillons. Le niveau est significatif pour D&D. */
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
        if (niveau < 1 || (systemeJeu == SystemeJeu.DND_5E_2024 && niveau > 20)) {
            throw new IllegalArgumentException("Niveau invalide pour ce système de jeu.");
        }
        if (caracteristiques == null || competences == null) {
            throw new IllegalArgumentException("Les caractéristiques et compétences doivent être renseignées (même vides).");
        }
        caracteristiques.forEach((nom, valeur) -> {
            if (nom == null || !systemeJeu.getCaracteristiques().contains(nom) || valeur == null || valeur < 1
                    || (systemeJeu == SystemeJeu.DND_5E_2024 && valeur > 30)) {
                throw new IllegalArgumentException("Caractéristique invalide : " + nom);
            }
        });
        competences.forEach((nom, valeur) -> {
            if (nom == null || !systemeJeu.getCompetences().contains(nom) || valeur == null
                    || (systemeJeu == SystemeJeu.ANNEAU_UNIQUE_V2 && (valeur < 0 || valeur > 6))) {
                throw new IllegalArgumentException("Compétence invalide : " + nom);
            }
        });
        var resultat = ReglesCreation.calculer(systemeJeu, creation);
        if (creationValidee && ((!progression && niveau != 1) || !resultat.erreurs().isEmpty())) {
            throw new IllegalArgumentException(niveau != 1 ? "Le parcours crée un personnage débutant ; la progression est distincte."
                    : String.join("\n", resultat.erreurs()));
        }
        this.creation = creation;
        this.creationValidee = creationValidee;
        if (creationValidee && !progression) {
            caracteristiques = resultat.caracteristiques();
            competences = resultat.competences();
        }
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
    public List<String> getErreursCreation() { return deriveesExternes != null ? List.of() : ReglesCreation.calculer(systemeJeu, creation).erreurs(); }
    public Map<String, Integer> getValeursDerivees() {
        if (deriveesExternes != null) return deriveesExternes;
        var valeurs = new java.util.LinkedHashMap<>(ReglesCreation.calculer(systemeJeu, creation).derivees());
        if (progression) caracteristiques.forEach((nom, score) -> valeurs.put(
                systemeJeu == SystemeJeu.DND_5E_2024 ? "MOD_" + nom : "SR_" + nom,
                systemeJeu == SystemeJeu.DND_5E_2024 ? Math.floorDiv(score - 10, 2) : 20 - score
                        - (creation != null && "PROUESSE".equals(creation.choix("vertu")) && nom.equals(creation.choix("attributProuesse")) ? 1 : 0)));
        return Map.copyOf(valeurs);
    }

    public SystemeJeu getSystemeJeu() { return systemeJeu; }
    public int getNiveau() { return niveau; }
    public Map<String, Integer> getCaracteristiques() { return caracteristiques; }
    public Map<String, Integer> getCompetences() { return competences; }
}
