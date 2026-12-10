package aventure.solo.controller;

import aventure.solo.application.ModifierImageCommunauteUseCase;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.*;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

class ImageCommunauteControllerTest {
    private static final String IMAGE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=";

    @Test
    void addsReframesReplacesAndRemovesTheSelectedCommunityImage() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var camelot = new Communaute("Camelot", TailleCommunaute.VILLE); camelot.setId(UUID.randomUUID());
        camelot.setPonderation(3); camelot.setDescription("Une cité fortifiée");
        var dirigeant = new Personnage("Arthur", "Roi"); camelot.setDirigeant(dirigeant);
        var bree = new Communaute("Bree", TailleCommunaute.BOURGADE); bree.setId(UUID.randomUUID());
        aventure.ajouterGroupe(camelot); aventure.ajouterGroupe(bree);
        var mvc = MockMvcBuilders.standaloneSetup(new ImageCommunauteController(new ModifierImageCommunauteUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/communaute/" + camelot.getId() + "/image";
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":\"" + IMAGE + "\",\"imageCadrage\":{\"zoom\":2,\"x\":20,\"y\":80}}"))
                .andReturn().getResponse().getStatus());
        assertEquals(IMAGE, camelot.getImage());
        assertEquals(new CadrageImage(2, 20, 80), camelot.getImageCadrage());
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":\"" + IMAGE + "\",\"imageCadrage\":{\"zoom\":3,\"x\":10,\"y\":90}}"))
                .andReturn().getResponse().getStatus());
        assertEquals(new CadrageImage(3, 10, 90), camelot.getImageCadrage());
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":\"data:image/jpeg;base64,/9j/2Q==\"}")).andReturn().getResponse().getStatus());
        assertEquals("data:image/jpeg;base64,/9j/2Q==", camelot.getImage());
        assertEquals(CadrageImage.CENTRE, camelot.getImageCadrage());
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"image\":null}")).andReturn().getResponse().getStatus());
        assertNull(camelot.getImage()); assertNull(bree.getImage());
        assertEquals(3, camelot.getPonderation()); assertSame(dirigeant, camelot.getDirigeant());
        assertEquals("Une cité fortifiée", camelot.getDescription());
        verify(repository, times(4)).save(aventure);
        clearInvocations(repository);
        for (String body : List.of("{\"image\":\"invalide\"}", "{\"image\":\"data:image/png;base64,Ym9uam91cg==\"}",
                "{\"image\":\"" + IMAGE + "\",\"imageCadrage\":{\"zoom\":5,\"x\":50,\"y\":50}}")) {
            assertEquals(400, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(body)).andReturn().getResponse().getStatus());
        }
        assertEquals(404, mvc.perform(put("/aventure/" + id + "/communaute/" + UUID.randomUUID() + "/image")
                .contentType(MediaType.APPLICATION_JSON).content("{\"image\":null}")).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(put("/aventure/" + UUID.randomUUID() + "/communaute/" + camelot.getId() + "/image")
                .contentType(MediaType.APPLICATION_JSON).content("{\"image\":null}")).andReturn().getResponse().getStatus());
        verify(repository, never()).save(any());
    }
}
