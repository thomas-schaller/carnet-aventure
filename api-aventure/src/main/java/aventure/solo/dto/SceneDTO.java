package aventure.solo.dto;

import lombok.Data;
import java.util.UUID;

@Data
public class SceneDTO {
    private UUID id;
    private  String titre;
    private  String description;
    private int numeroScene;
    private String image;

}
