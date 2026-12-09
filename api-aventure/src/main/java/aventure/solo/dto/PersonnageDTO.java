package aventure.solo.dto;

import lombok.Data;
import java.util.ArrayList;
import java.util.List;


@Data
public class PersonnageDTO {

    private String name;

    // La description physique et mental du personnage
    private String description;

    //l'historique du personnage dans l'aventure
    private String historique;

    private List<String> inventaire = new ArrayList<>();

}
