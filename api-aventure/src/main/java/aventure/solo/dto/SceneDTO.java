package aventure.solo.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class SceneDTO {
    private aventure.solo.value.MaitriseScene maitrise;
    private Integer chaosAvant;
    private Integer chaosApres;
    private java.util.List<aventure.solo.model.PassageNarratif> passages;
    private UUID id;
    private  String titre;
    private  String description;
    private int numeroScene;

}
