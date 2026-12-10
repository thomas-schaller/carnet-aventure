package aventure.solo.controller;

import aventure.solo.application.*;
import aventure.solo.model.*;
import aventure.solo.mapper.ObjectifMapperImpl;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.StatutIntrigue;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class ObjectifControllerTest {
    @Test
    void createsEditsAndRejectsInvalidOrUnrelatedIntrigues() throws Exception {
        var repository = mock(AventureRepository.class);
        var aventure = new Aventure("Voyage", 5);
        UUID id = UUID.randomUUID();
        when(repository.findById(id)).thenReturn(Optional.of(aventure));
        var mapper = new ObjectifMapperImpl();
        var mvc = MockMvcBuilders.standaloneSetup(new ObjectifController(new AjoutObjectifUseCase(repository),
                new ModifierObjectifUseCase(repository), mapper)).setControllerAdvice(new ErreurModeleHandler()).build();
        String url = "/aventure/" + id + "/objectif";
        assertEquals(200, mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"Trouver le Graal\",\"statut\":\"FAILED\"}")).andReturn().getResponse().getStatus());
        var intrigue = aventure.getObjectifs().getFirst();
        assertEquals(StatutIntrigue.ACTIVE, intrigue.getStatut());
        intrigue.setId(UUID.randomUUID());
        String modification = url + "/" + intrigue.getId();
        assertEquals(200, mvc.perform(put(modification).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"Le Graal a été détruit\",\"statut\":\"FAILED\"}")).andReturn().getResponse().getStatus());
        assertEquals(StatutIntrigue.FAILED, intrigue.getStatut());
        assertEquals(intrigue.getId(), mapper.toDTO(intrigue).getId());
        assertEquals(intrigue.getId(), mapper.toDomain(mapper.toDTO(intrigue)).getId());
        assertEquals(400, mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"   \"}")).andReturn().getResponse().getStatus());
        assertEquals(400, mvc.perform(put(modification).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"Texte\",\"statut\":\"INCONNU\"}")).andReturn().getResponse().getStatus());
        assertEquals(400, mvc.perform(put(modification).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"Texte\",\"statut\":null}")).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(put(url + "/" + UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"description\":\"Texte\"}")).andReturn().getResponse().getStatus());
        verify(repository, times(2)).save(aventure);
    }
}
