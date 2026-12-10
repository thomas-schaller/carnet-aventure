package aventure.solo.controller;

import aventure.solo.application.ModifierPonderationUseCase;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/aventure/{id}")
public class PonderationController {
    private final ModifierPonderationUseCase useCase;

    public PonderationController(ModifierPonderationUseCase useCase) { this.useCase = useCase; }

    public record ChoixPonderation(java.math.BigDecimal ponderation) {
        int valeur() {
            if (ponderation == null) throw new IllegalArgumentException("La pondération est obligatoire.");
            try { return ponderation.intValueExact(); }
            catch (ArithmeticException exception) { throw new IllegalArgumentException("La pondération doit être un entier de 1 à 3."); }
        }
    }

    @PutMapping("/personnage/{personnageId}/ponderation")
    public void personnage(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId,
                            @RequestBody ChoixPonderation choix) {
        useCase.personnage(id, personnageId, choix.valeur());
    }

    @PutMapping("/communaute/{communauteId}/ponderation")
    public void communaute(@PathVariable("id") UUID id, @PathVariable("communauteId") UUID communauteId,
                           @RequestBody ChoixPonderation choix) {
        useCase.communaute(id, communauteId, choix.valeur());
    }

    @PutMapping("/objectif/{objectifId}/ponderation")
    public void intrigue(@PathVariable("id") UUID id, @PathVariable("objectifId") UUID objectifId,
                         @RequestBody ChoixPonderation choix) {
        useCase.intrigue(id, objectifId, choix.valeur());
    }
}
