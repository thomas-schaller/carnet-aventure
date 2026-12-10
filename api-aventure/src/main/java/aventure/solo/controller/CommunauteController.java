package aventure.solo.controller;

import aventure.solo.application.AjoutCommunauteUseCase;
import aventure.solo.model.Communaute;
import aventure.solo.value.TailleCommunaute;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/aventure/{id}/communaute")
public class CommunauteController {
    private final AjoutCommunauteUseCase ajout;

    public CommunauteController(AjoutCommunauteUseCase ajout) { this.ajout = ajout; }

    public record CreationCommunaute(String nom, TailleCommunaute taille, String description) { }

    @PostMapping
    public void creer(@PathVariable("id") UUID id, @RequestBody CreationCommunaute choix) {
        var communaute = new Communaute(choix.nom() == null ? null : choix.nom().trim(), choix.taille());
        communaute.setDescription(choix.description());
        ajout.execute(id, communaute);
    }
}
