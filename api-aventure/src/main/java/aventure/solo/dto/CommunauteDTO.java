package aventure.solo.dto;

import aventure.solo.value.TailleCommunaute;
import lombok.Data;
import java.util.List;
import java.util.UUID;

@Data
public class CommunauteDTO {
    private UUID id;
    private String nom;
    private String image;
    private aventure.solo.value.CadrageImage imageCadrage;
    private TailleCommunaute taille;
    private String description;
    private int ponderation = 1;
    private PersonnageDTO dirigeant;
    private List<PersonnageDTO> individusNotables;
    private String calamiteActuelle;
    private List<String> traitsDistinctifs;
    private String estCelebrePour;
    private List<String> lieuxInteret;
    private java.math.BigDecimal valeurObjetLePlusCher;
}
