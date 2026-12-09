package aventure.solo.controller;

import aventure.solo.application.ModifierImagePersonnageUseCase;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/aventure/{id}/personnage/{personnageId}/image")
public class ImagePersonnageController {
    private final ModifierImagePersonnageUseCase useCase;

    public ImagePersonnageController(ModifierImagePersonnageUseCase useCase) { this.useCase = useCase; }

    public record ImagePersonnage(String image, aventure.solo.value.CadrageImage imageCadrage) { }

    @PutMapping
    public void modifier(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId,
                         @RequestBody ImagePersonnage image) {
        useCase.execute(id, personnageId, image.image(), image.imageCadrage());
    }
}
