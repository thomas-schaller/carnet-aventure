package aventure.solo.dto;

import lombok.Data;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;


@Data
public class PersonnageDTO {
    private int ponderation = 1;

    private String couleur;
    private UUID id;
    private String image;
    private aventure.solo.value.CadrageImage imageCadrage;
    private FichePersonnageDTO fiche;
    private aventure.solo.model.ReferenceFiche referenceFiche;
    private String erreurFiche;
    private boolean estJoueur;
    private String name;

    // La description physique et mental du personnage
    private String description;

    //l'historique du personnage dans l'aventure
    private String historique;

    private List<String> inventaire = new ArrayList<>();

}
