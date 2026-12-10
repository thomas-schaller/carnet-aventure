package aventure.solo.controller;

import aventure.solo.application.ModifierImageCommunauteUseCase;
import aventure.solo.value.CadrageImage;
import java.util.UUID;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/aventure/{id}/communaute/{communauteId}/image")
public class ImageCommunauteController {
    private final ModifierImageCommunauteUseCase useCase;

    public ImageCommunauteController(ModifierImageCommunauteUseCase useCase) { this.useCase = useCase; }

    public record ImageCommunaute(String image, CadrageImage imageCadrage) { }

    @PutMapping
    public void modifier(@PathVariable("id") UUID id, @PathVariable("communauteId") UUID communauteId,
                         @RequestBody ImageCommunaute image) {
        useCase.execute(id, communauteId, image.image(), image.imageCadrage());
    }
}
