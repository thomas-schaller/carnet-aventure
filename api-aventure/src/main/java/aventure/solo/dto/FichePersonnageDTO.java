package aventure.solo.dto;

import aventure.solo.value.SystemeJeu;
import lombok.Data;
import java.util.LinkedHashMap;
import java.util.Map;

@Data
public class FichePersonnageDTO {
    private aventure.solo.model.creation.ChoixCreation creation;
    private boolean creationValidee;
    private java.util.List<String> erreursCreation;
    private Map<String, Integer> valeursDerivees;
    private SystemeJeu systemeJeu;
    private int niveau = 1;
    private Map<String, Integer> caracteristiques = new LinkedHashMap<>();
    private Map<String, Integer> competences = new LinkedHashMap<>();
}
