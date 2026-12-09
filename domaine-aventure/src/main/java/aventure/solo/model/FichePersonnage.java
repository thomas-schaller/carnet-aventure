package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import java.util.Map;
import java.util.List;
import aventure.solo.model.creation.ChoixCreation;
import aventure.solo.model.creation.ReglesCreation;

/** Fiche immuable avec choix de création et résultats calculés.
 * Les anciennes fiches restent des brouillons. Le niveau est significatif pour D&D. */
public final class FichePersonnage {
    private final ChoixCreation creation;
    private final boolean creationValidee;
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
        if (creationValidee && (niveau != 1 || !resultat.erreurs().isEmpty())) {
            throw new IllegalArgumentException(niveau != 1 ? "Le parcours crée un personnage débutant ; la progression est distincte."
                    : String.join("\n", resultat.erreurs()));
        }
        this.creation = creation;
        this.creationValidee = creationValidee;
        if (creationValidee) {
            caracteristiques = resultat.caracteristiques();
            competences = resultat.competences();
        }
        this.systemeJeu = systemeJeu;
        this.niveau = niveau;
        this.caracteristiques = Map.copyOf(caracteristiques);
        this.competences = Map.copyOf(competences);
    }

    public ChoixCreation getCreation() { return creation; }
    public boolean isCreationValidee() { return creationValidee; }
    public String getClasse() { return creation == null ? null : creation.choix("classe"); }
    public List<String> getErreursCreation() { return ReglesCreation.calculer(systemeJeu, creation).erreurs(); }
    public Map<String, Integer> getValeursDerivees() { return ReglesCreation.calculer(systemeJeu, creation).derivees(); }

    public SystemeJeu getSystemeJeu() { return systemeJeu; }
    public int getNiveau() { return niveau; }
    public Map<String, Integer> getCaracteristiques() { return caracteristiques; }
    public Map<String, Integer> getCompetences() { return competences; }
}
