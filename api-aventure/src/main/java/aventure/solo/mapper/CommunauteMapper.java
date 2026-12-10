package aventure.solo.mapper;

import aventure.solo.dto.CommunauteDTO;
import aventure.solo.model.Communaute;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring", uses = PersonnageMapper.class)
public interface CommunauteMapper {
    CommunauteDTO toDTO(Communaute communaute);
    Communaute toDomain(CommunauteDTO dto);
}
