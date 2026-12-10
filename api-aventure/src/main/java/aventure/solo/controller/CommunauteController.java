package aventure.solo.controller;

import aventure.solo.application.AjoutCommunauteUseCase;
import aventure.solo.application.ModifierCommunauteUseCase;
import aventure.solo.model.Communaute;
import aventure.solo.value.TailleCommunaute;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/aventure/{id}/communaute")
public class CommunauteController {
    private final AjoutCommunauteUseCase ajout;

    private final ModifierCommunauteUseCase modification;
    public CommunauteController(AjoutCommunauteUseCase ajout, ModifierCommunauteUseCase modification) {
        this.ajout = ajout; this.modification = modification;
    }

    public record CreationCommunaute(String nom, TailleCommunaute taille, String description,
            java.util.List<String> traitsDistinctifs, String estCelebrePour, String calamiteActuelle,
            java.util.List<String> lieuxInteret, java.math.BigDecimal valeurObjetLePlusCher,
            UUID dirigeantId, java.util.List<UUID> individusNotablesIds) { }

    @PostMapping
    public void creer(@PathVariable("id") UUID id, @RequestBody CreationCommunaute choix) {
        ajout.execute(id, construire(choix), choix.dirigeantId(), choix.individusNotablesIds());
    }

    @PutMapping("/{communauteId}")
    public void modifier(@PathVariable("id") UUID id, @PathVariable("communauteId") UUID communauteId,
                         @RequestBody CreationCommunaute choix) {
        modification.execute(id, communauteId, construire(choix), choix.dirigeantId(), choix.individusNotablesIds());
    }

    private Communaute construire(CreationCommunaute choix) {
        var communaute = new Communaute(choix.nom() == null ? null : choix.nom().trim(), choix.taille());
        communaute.setDescription(choix.description());
        communaute.setTraitsDistinctifs(choix.traitsDistinctifs());
        communaute.setEstCelebrePour(choix.estCelebrePour());
        communaute.setCalamiteActuelle(choix.calamiteActuelle());
        communaute.setLieuxInteret(choix.lieuxInteret());
        communaute.setValeurObjetLePlusCher(choix.valeurObjetLePlusCher());
        return communaute;
    }
}
