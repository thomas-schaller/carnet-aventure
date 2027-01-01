package aventure.solo.mapper;

import aventure.solo.dto.PersonnageDTO;
import aventure.solo.dto.FichePersonnageDTO;
import aventure.solo.model.FichePersonnage;
import java.util.LinkedHashMap;
import aventure.solo.model.Groupe;
import aventure.solo.model.Personnage;
import org.mapstruct.AfterMapping;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface PersonnageMapper {

    default FichePersonnage toDomain(FichePersonnageDTO dto) {
        return dto == null ? null : new FichePersonnage(
                new aventure.solo.value.SystemeJeu(dto.getSystemeJeu()), dto.getNiveau(), dto.getCaracteristiques(), dto.getCompetences(), dto.getCreation(), dto.isCreationValidee());
    }

    default FichePersonnageDTO toDTO(FichePersonnage fiche) {
        if (fiche == null) return null;
        var dto = new FichePersonnageDTO();
        dto.setCreation(fiche.getCreation());
        dto.setCreationValidee(fiche.isCreationValidee());
        dto.setErreursCreation(fiche.getErreursCreation());
        dto.setValeursDerivees(fiche.getValeursDerivees());
        dto.setSystemeJeu(fiche.getSystemeJeu().id());
        dto.setNiveau(fiche.getNiveau());
        dto.setCaracteristiques(new LinkedHashMap<>(fiche.getCaracteristiques()));
        dto.setCompetences(new LinkedHashMap<>(fiche.getCompetences()));
        return dto;
    }

    default aventure.solo.dto.ReferenceFicheDTO toDTO(aventure.solo.model.ReferenceFiche reference) {
        return aventure.solo.dto.ReferenceFicheDTO.from(reference);
    }

    @Mapping(target = "referenceFiche", ignore = true)
    @Mapping(target = "inventaire", ignore = true)
    @Mapping(target = "estJoueur", dependsOn = "fiche")
    Personnage toDomain(PersonnageDTO dto);

    @Mapping(target = "erreurFiche", ignore = true)
    @Mapping(target = "estJoueur", expression = "java(personnage.estJoueur())")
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
