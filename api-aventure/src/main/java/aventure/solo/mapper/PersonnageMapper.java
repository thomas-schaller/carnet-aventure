package aventure.solo.mapper;

import aventure.solo.dto.PersonnageDTO;
import aventure.solo.model.Groupe;
import aventure.solo.model.Personnage;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface PersonnageMapper {

    @Mapping(target = "inventaire", ignore = true)
    Personnage toDomain(PersonnageDTO dto);

    @Mapping(target = "name", source = "nom")
    PersonnageDTO toDTO(Personnage personnage);

    default PersonnageDTO toDTO(Groupe groupe) {
        if (groupe instanceof Personnage personnage) {
            return toDTO(personnage);
        }
        return null;
    }

    @AfterMapping
    default void enrichDomain(PersonnageDTO dto, @MappingTarget Personnage personnage) {
        if (dto.getInventaire() != null) {
            dto.getInventaire().forEach(personnage::ajouterObjetInventaire);
        }
        if (dto.getHistorique() != null && !dto.getHistorique().isBlank()) {
            for (String h : dto.getHistorique().split("\n")) {
                if (!h.isBlank()) {
                    personnage.ajouterHistorique(h);
                }
            }
        }
    }
}
