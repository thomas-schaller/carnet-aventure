package aventure.solo.controller;

import aventure.solo.application.AjoutObjectifUseCase;
import aventure.solo.application.ModifierObjectifUseCase;
import aventure.solo.dto.ObjectifDTO;
import aventure.solo.mapper.ObjectifMapper;
import aventure.solo.model.Intrigue;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/aventure/{id}/objectif")
public class ObjectifController {
    private final AjoutObjectifUseCase ajout;
    private final ModifierObjectifUseCase modification;
    private final ObjectifMapper mapper;

    public ObjectifController(AjoutObjectifUseCase ajout, ModifierObjectifUseCase modification, ObjectifMapper mapper) {
        this.ajout = ajout;
        this.modification = modification;
        this.mapper = mapper;
    }

    @PostMapping
    public void creer(@PathVariable("id") UUID aventureId, @RequestBody ObjectifDTO objectif) {
        ajout.execute(aventureId, new Intrigue(objectif.getDescription()));
    }

    @PutMapping("/{objectifId}")
    public void modifier(@PathVariable("id") UUID aventureId, @PathVariable("objectifId") UUID objectifId,
                         @RequestBody ObjectifDTO objectif) {
        var intrigue = convertir(objectif);
        modification.execute(aventureId, objectifId, intrigue.getDescription(), intrigue.getStatut());
    }

    private Intrigue convertir(ObjectifDTO objectif) {
        if (objectif.getStatut() == null) throw new IllegalArgumentException("Le statut de l’intrigue est obligatoire.");
        return mapper.toDomain(objectif);
    }

}
