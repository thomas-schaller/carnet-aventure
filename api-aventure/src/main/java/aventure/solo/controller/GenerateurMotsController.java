package aventure.solo.controller;

import aventure.solo.application.GenerateurMotsUseCase;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/configuration/generateur-mots")
public class GenerateurMotsController {
    private final GenerateurMotsUseCase useCase;
    public GenerateurMotsController(GenerateurMotsUseCase useCase) { this.useCase = useCase; }
    public record ChoixUrl(String url) { }
    @GetMapping
    public GenerateurMotsUseCase.Etat consulter() { return useCase.consulter(); }
    @PostMapping("/tester")
    public GenerateurMotsUseCase.Etat configurerEtTester(@RequestBody ChoixUrl choix) {
        if (choix == null) throw new IllegalArgumentException("L’URL du générateur est obligatoire.");
        return useCase.configurerEtTester(choix.url());
    }
}
