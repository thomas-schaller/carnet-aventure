package aventure.solo.controller;

import aventure.solo.application.ModifierImagePersonnageUseCase;
import aventure.solo.model.Aventure;
import aventure.solo.model.Personnage;
import aventure.solo.port.AventureRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

class ImagePersonnageControllerTest {
    @Test
    void acceptsPortraitUpdatesAndRemovalAndReturnsValidationAndMissingCharacterErrors() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        var personnage = new Personnage("Arthur", "Roi");
        personnage.setId(UUID.randomUUID());
        aventure.ajouterGroupe(personnage);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var mvc = MockMvcBuilders.standaloneSetup(new ImagePersonnageController(new ModifierImagePersonnageUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/personnage/" + personnage.getId() + "/image";
        String image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":\"" + image + "\",\"imageCadrage\":{\"zoom\":2,\"x\":20,\"y\":80}}")).andReturn().getResponse().getStatus());
        assertEquals(image, personnage.getImage());
        assertEquals(2, personnage.getImageCadrage().zoom());
        assertEquals(20, personnage.getImageCadrage().x());
        assertEquals(80, personnage.getImageCadrage().y());
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":null}")).andReturn().getResponse().getStatus());
        assertNull(personnage.getImage());
        assertEquals(400, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":\"invalid\"}")).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(put("/aventure/" + id + "/personnage/" + UUID.randomUUID() + "/image")
                .contentType(MediaType.APPLICATION_JSON).content("{\"image\":null}")).andReturn().getResponse().getStatus());
        verify(repository, times(2)).save(aventure);
    }
}
