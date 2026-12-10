package aventure.solo.model;

import java.util.List;
import java.util.function.IntUnaryOperator;
import java.util.regex.Pattern;

public record JetDes(String expression, List<Integer> resultats, int modificateur, int total) {
    private static final Pattern FORMULE = Pattern.compile("(?i)([0-9]{0,3})d([0-9]{1,4})([+-][0-9]{1,5})?");
    public static JetDes lancer(String expression, IntUnaryOperator de) {
        var formule = expression == null ? "" : expression.replaceAll("\\s", "");
        var match = FORMULE.matcher(formule);
        if (!match.matches()) throw new IllegalArgumentException("Utilisez une formule comme 1d20, 2d6+3 ou d100.");
        int nombre = match.group(1).isEmpty() ? 1 : Integer.parseInt(match.group(1));
        int faces = Integer.parseInt(match.group(2));
        int mod = match.group(3) == null ? 0 : Integer.parseInt(match.group(3));
        if (nombre < 1 || nombre > 100 || faces < 2 || faces > 1000) {
            throw new IllegalArgumentException("Un jet contient de 1 à 100 dés, de 2 à 1 000 faces.");
        }
        var resultats = java.util.stream.IntStream.range(0, nombre).map(i -> de.applyAsInt(faces)).boxed().toList();
        return new JetDes(nombre + "d" + faces + (mod == 0 ? "" : mod > 0 ? "+" + mod : "" + mod),
                resultats, mod, resultats.stream().mapToInt(Integer::intValue).sum() + mod);
    }
    public String decrire() { return expression + " : " + resultats + (modificateur == 0 ? "" : " (modificateur " + modificateur + ")") + " → " + total; }
}
