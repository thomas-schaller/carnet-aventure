package aventure.solo.model;

import aventure.solo.value.SystemeJeu;
import java.util.*;
import java.util.function.IntUnaryOperator;

/** Tests de caractéristiques/compétences ; le récit reste une décision du joueur. */
public final class ResolutionAction {
    public enum ModeJet { NORMAL, FAVORABLE, DEFAVORABLE }
    public record Choix(String caracteristique, String competence, int seuil, ModeJet mode,
                        Integer modificateur, Integer desBonus, Boolean fatigue, Boolean melancolique) {
        public Choix {
            modificateur = modificateur == null ? 0 : modificateur;
            desBonus = desBonus == null ? 0 : desBonus;
            fatigue = Boolean.TRUE.equals(fatigue); melancolique = Boolean.TRUE.equals(melancolique);
        }
    }
    public record Resultat(boolean reussite, String description, Map<String, String> donnees) { }

    public static Resultat resoudre(Personnage personnage, Choix choix, IntUnaryOperator de) {
        var fiche = personnage.getFiche();
        if (fiche == null) throw new IllegalArgumentException("Une fiche est nécessaire pour résoudre un test.");
        if (choix == null || choix.mode() == null || choix.seuil() < 1 || choix.seuil() > 1000
                || Math.abs((long) choix.modificateur()) > 1000 || choix.desBonus() < -6 || choix.desBonus() > 6) {
            throw new IllegalArgumentException("Paramètres de résolution invalides.");
        }
        boolean competence = choix.competence() != null && !choix.competence().isBlank();
        if (competence ? !fiche.getSystemeJeu().getCompetences().contains(choix.competence())
                : !fiche.getSystemeJeu().getCaracteristiques().contains(choix.caracteristique())) {
            throw new IllegalArgumentException("Choisissez une caractéristique ou compétence du système de jeu.");
        }
        var donnees = new LinkedHashMap<String, String>();
        donnees.put("systemeJeu", fiche.getSystemeJeu().name());
        donnees.put("test", competence ? choix.competence() : choix.caracteristique());
        donnees.put("seuil", "" + choix.seuil()); donnees.put("mode", choix.mode().name());
        donnees.put("modificateur", "" + choix.modificateur());
        boolean succes;
        String description;
        if (fiche.getSystemeJeu() == SystemeJeu.DND_5E_2024) {
            int bonus;
            if (competence) {
                if (!fiche.getCompetences().containsKey(choix.competence())) {
                    throw new IllegalArgumentException("Le bonus de cette compétence doit être renseigné dans la fiche.");
                }
                bonus = fiche.getCompetences().get(choix.competence());
            } else {
                var score = fiche.getCaracteristiques().get(choix.caracteristique());
                if (score == null) throw new IllegalArgumentException("La caractéristique est absente de la fiche.");
                bonus = Math.floorDiv(score - 10, 2);
            }
            var jets = jets(20, choix.mode(), de);
            int retenu = retenir(jets, choix.mode());
            int total = retenu + bonus + choix.modificateur();
            succes = total >= choix.seuil();
            donnees.put("des", jets.toString()); donnees.put("retenu", "" + retenu);
            donnees.put("bonusFiche", "" + bonus); donnees.put("total", "" + total);
            description = "d20 " + jets + ", retenu " + retenu + " + bonus de fiche " + bonus
                    + " + modificateur " + choix.modificateur() + " = " + total + " / DD " + choix.seuil();
        } else {
            if (!competence) throw new IllegalArgumentException("Choisissez une compétence pour L’Anneau Unique.");
            Integer rang = fiche.getCompetences().get(choix.competence());
            if (rang == null) throw new IllegalArgumentException("Le rang de cette compétence est absent de la fiche.");
            int nombre = Math.max(0, rang + choix.desBonus());
            var exploits = jets(12, choix.mode(), de);
            int exploit = retenirExploit(exploits, choix.mode(), choix.melancolique());
            var succesDes = java.util.stream.IntStream.range(0, nombre).map(i -> de.applyAsInt(6)).boxed().toList();
            int total = (exploit > 10 ? 0 : exploit) + succesDes.stream()
                    .mapToInt(v -> choix.fatigue() && v <= 3 ? 0 : v).sum() + choix.modificateur();
            succes = exploit == 12 || (!(exploit == 11 && choix.melancolique()) && total >= choix.seuil());
            long tengwars = succes ? succesDes.stream().filter(v -> v == 6).count() : 0;
            donnees.put("desExploit", exploits.toString()); donnees.put("exploitRetenu", "" + exploit);
            donnees.put("desSucces", succesDes.toString()); donnees.put("rang", "" + rang);
            donnees.put("desBonus", "" + choix.desBonus()); donnees.put("fatigue", "" + choix.fatigue());
            donnees.put("melancolique", "" + choix.melancolique()); donnees.put("total", "" + total);
            donnees.put("tengwars", "" + tengwars);
            description = "Dé d’exploit " + exploits.stream().map(ResolutionAction::symbole).toList()
                    + ", retenu " + symbole(exploit) + ", dés de maîtrise " + succesDes
                    + (choix.fatigue() ? " (fatigué : 1–3 valent zéro)" : "")
                    + " ; total " + total + " / SR " + choix.seuil() + " ; " + tengwars + " tengwar(s)";
        }
        donnees.put("reussite", "" + succes);
        return new Resultat(succes, description + " → " + (succes ? "Réussite" : "Échec"), Map.copyOf(donnees));
    }
    private static List<Integer> jets(int faces, ModeJet mode, IntUnaryOperator de) {
        int premier = de.applyAsInt(faces);
        return mode == ModeJet.NORMAL ? List.of(premier) : List.of(premier, de.applyAsInt(faces));
    }
    private static int retenir(List<Integer> jets, ModeJet mode) {
        return mode == ModeJet.DEFAVORABLE ? Collections.min(jets) : Collections.max(jets);
    }
    private static int retenirExploit(List<Integer> jets, ModeJet mode, boolean melancolique) {
        // Gandalf réussit toujours ; l’Œil vaut zéro et est le pire résultat si mélancolique.
        java.util.function.ToIntFunction<Integer> valeur = v -> v == 12 ? 100 : v == 11 ? (melancolique ? -100 : 0) : v;
        var ordre = Comparator.comparingInt(valeur);
        return (mode == ModeJet.DEFAVORABLE ? jets.stream().min(ordre) : jets.stream().max(ordre)).orElseThrow();
    }
    private static String symbole(int valeur) { return valeur == 12 ? "Gandalf" : valeur == 11 ? "Œil de Sauron" : "" + valeur; }
}
