package aventure.solo.dto;

import lombok.Data;

@Data
public class ObjectifDTO {
    private int ponderation = 1;
    private java.util.UUID id;
    String description;
    String statut = "ACTIVE";
}
