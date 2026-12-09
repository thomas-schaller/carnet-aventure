package aventure.solo.model.creation;

import java.util.List;
import java.util.Map;

/** Choix conservés séparément des résultats calculés. Les champs non applicables restent vides. */
public record ChoixCreation(Map<String, String> identite, Map<String, Integer> scoresBase,
                            Map<String, Integer> ajustements, Map<String, Integer> rangs,
                            Map<String, List<String>> selections) {
    public ChoixCreation {
        try {
            identite = identite == null ? Map.of() : Map.copyOf(identite);
            scoresBase = scoresBase == null ? Map.of() : Map.copyOf(scoresBase);
            ajustements = ajustements == null ? Map.of() : Map.copyOf(ajustements);
            rangs = rangs == null ? Map.of() : Map.copyOf(rangs);
            selections = selections == null ? Map.of() : selections.entrySet().stream()
                    .collect(java.util.stream.Collectors.toUnmodifiableMap(Map.Entry::getKey, e -> List.copyOf(e.getValue())));
        } catch (NullPointerException exception) {
            throw new IllegalArgumentException("Les choix de création ne doivent pas contenir de valeurs nulles.");
        }
    }
    public String choix(String cle) { return identite.getOrDefault(cle, ""); }
    public List<String> selection(String cle) { return selections.getOrDefault(cle, List.of()); }
}
