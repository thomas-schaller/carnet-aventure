package aventure.solo.model;

import aventure.solo.port.LanceurDes;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/** Notation d'un lancer libre ; les valeurs aléatoires proviennent exclusivement du port. */
public record JetDes(String expression, List<Integer> resultats, int modificateur, int total) {
    private static final Pattern FORMULE = Pattern.compile("(?i)([0-9]{0,3})d([0-9]{1,4})([+-][0-9]{1,5})?");
    public static JetDes lancer(String expression, LanceurDes des) {
        var formule = expression == null ? "" : expression.replaceAll("\\s", "");
        var match = FORMULE.matcher(formule);
        if (!match.matches()) throw new IllegalArgumentException("Utilisez une formule comme 1d20, 2d6+3 ou d100.");
        int nombre = match.group(1).isEmpty() ? 1 : Integer.parseInt(match.group(1));
        int faces = Integer.parseInt(match.group(2));
        int mod = match.group(3) == null ? 0 : Integer.parseInt(match.group(3));
        if (nombre < 1 || nombre > 100 || !Set.of(4, 6, 8, 10, 12, 20, 100).contains(faces))
            throw new IllegalArgumentException("Utilisez de 1 à 100 dés parmi d4, d6, d8, d10, d12, d20 et d100.");
        if (des == null) throw new IllegalStateException("Le lanceur de dés n’est pas configuré.");
        var resultats = List.copyOf(des.lancer(faces, nombre, mod));
        int minimum = faces == 10 || faces == 100 ? 0 : 1;
        if (resultats.size() != nombre || resultats.stream().anyMatch(v -> v < minimum || v >= minimum + faces))
            throw new IllegalStateException("Résultat du lanceur de dés invalide.");
        return new JetDes(nombre + "d" + faces + (mod == 0 ? "" : mod > 0 ? "+" + mod : "" + mod),
                resultats, mod, resultats.stream().mapToInt(Integer::intValue).sum() + mod);
    }
    public String decrire() { return expression + " : " + resultats + (modificateur == 0 ? "" : " (modificateur " + modificateur + ")") + " → " + total; }
}
