package aventure.solo.dto;

import lombok.Data;

import java.util.List;

@Data
public class AventureDTO {
    String systemeJeu;
    int chaosFactor;
    String id;
    String universId;
    String titre;
    String notes;
    List<PersonnageDTO> personnages;
    List<CommunauteDTO> communautes;
    List<ObjectifDTO> objectifs;
    List<SceneDTO> scenes;
}
