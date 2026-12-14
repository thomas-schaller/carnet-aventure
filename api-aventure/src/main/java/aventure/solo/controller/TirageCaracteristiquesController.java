package aventure.solo.controller;

import aventure.solo.application.TirerCaracteristiquesUseCase;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
public class TirageCaracteristiquesController {
    private final TirerCaracteristiquesUseCase useCase;
    public TirageCaracteristiquesController(TirerCaracteristiquesUseCase useCase) { this.useCase = useCase; }
    @PostMapping("/aventure/{id}/personnage/{personnageId}/tirages-caracteristiques")
    public List<List<Integer>> lancer(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId) {
        return useCase.execute(id, personnageId);
    }
}
