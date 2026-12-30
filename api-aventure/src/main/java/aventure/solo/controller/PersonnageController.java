package aventure.solo.controller;

import aventure.solo.application.AjoutPersonnageUseCase;
import aventure.solo.application.ModifierTypePersonnageUseCase;
import aventure.solo.dto.PersonnageDTO;
import aventure.solo.mapper.PersonnageMapper;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/aventure")
public class PersonnageController {
    AjoutPersonnageUseCase usecase;
    PersonnageMapper mapper;
    private final ModifierTypePersonnageUseCase modifierType;

    public PersonnageController(AjoutPersonnageUseCase usecase, PersonnageMapper mapper, ModifierTypePersonnageUseCase modifierType)
    {
        this.modifierType = modifierType;
        this.usecase = usecase;
        this.mapper=mapper;
    }

    public record TypePersonnage(Boolean estJoueur) { }

    @PutMapping("/{id}/personnage/{personnageId}/type")
    public void modifierType(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId,
                             @RequestBody TypePersonnage type) {
        if (type.estJoueur() == null) throw new IllegalArgumentException("Précisez si le personnage est joueur ou non.");
        modifierType.execute(id, personnageId, type.estJoueur());
    }

    @PostMapping("/{id}/personnage")
    public UUID ajouterPersonnage(@PathVariable("id") UUID id, @RequestBody PersonnageDTO personnage)
    {
        if (personnage.getFiche() != null || personnage.getReferenceFiche() != null || personnage.isEstJoueur())
            throw new IllegalArgumentException("Créez le personnage narratif puis rattachez sa fiche via le gestionnaire.");
        return usecase.execute(id,mapper.toDomain(personnage));
    }

}
