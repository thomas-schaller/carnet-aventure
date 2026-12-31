package aventure.solo.controller;

import aventure.solo.application.ModifierInformationsPersonnageUseCase;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;
import static aventure.solo.application.ModifierInformationsPersonnageUseCase.Operation.*;

@RestController
@RequestMapping("/aventure/{id}/personnage/{personnageId}")
public class InformationsPersonnageController {
    private final ModifierInformationsPersonnageUseCase useCase;
    public InformationsPersonnageController(ModifierInformationsPersonnageUseCase useCase) { this.useCase = useCase; }
    public record Saisie(String texte) { }
    @PutMapping("/nom")
    public void nom(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Saisie saisie) {
        useCase.execute(id, personnageId, NOM, saisie.texte());
    }
    @PutMapping("/couleur")
    public void couleur(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Saisie saisie) {
        useCase.execute(id, personnageId, COULEUR, saisie.texte());
    }
    @PutMapping("/description")
    public void description(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Saisie saisie) {
        useCase.execute(id, personnageId, DESCRIPTION, saisie.texte());
    }
    @PostMapping("/historique")
    public void historique(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Saisie saisie) {
        useCase.execute(id, personnageId, HISTORIQUE, saisie.texte());
    }
    @PostMapping("/inventaire")
    public void inventaire(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody Saisie saisie) {
        useCase.execute(id, personnageId, INVENTAIRE, saisie.texte());
    }
}
