package aventure.solo.mapper;

import aventure.solo.dto.SceneDTO;
import aventure.solo.model.Scene;
import org.mapstruct.Mapper;
import org.mapstruct.AfterMapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface SceneMapper {

    SceneDTO toDTO(Scene scene);
    Scene toDomain(SceneDTO dto);
    @AfterMapping
    default void bilan(SceneDTO dto, @MappingTarget Scene scene) {
        if (dto.getMaitrise() != null && dto.getChaosAvant() != null && dto.getChaosApres() != null) {
            scene.setBilan(dto.getMaitrise(), dto.getChaosAvant(), dto.getChaosApres());
        }
    }
}
