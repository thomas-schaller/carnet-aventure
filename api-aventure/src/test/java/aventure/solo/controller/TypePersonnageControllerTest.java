package aventure.solo.controller;

import aventure.solo.application.AjoutPersonnageUseCase;
import aventure.solo.application.ModifierTypePersonnageUseCase;
import aventure.solo.mapper.PersonnageMapperImpl;
import aventure.solo.model.Personnage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.UUID;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class TypePersonnageControllerTest {
    @Test
    void returnsTheIdentifierOfAnUnknownCharacterForImmediateDialogueSelection() throws Exception {
        var ajout = mock(AjoutPersonnageUseCase.class);
        var id = UUID.randomUUID();
        when(ajout.execute(any(), any())).thenReturn(id);
        var mvc = MockMvcBuilders.standaloneSetup(new PersonnageController(ajout, new PersonnageMapperImpl(), mock(ModifierTypePersonnageUseCase.class))).build();
        var response = mvc.perform(post("/aventure/" + UUID.randomUUID() + "/personnage").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"\",\"description\":\"Un voyageur\",\"estJoueur\":false}")).andReturn().getResponse();
        assertEquals(200, response.getStatus());
        assertEquals("\"" + id + "\"", response.getContentAsString());
        var capture = ArgumentCaptor.forClass(Personnage.class);
        verify(ajout).execute(any(), capture.capture());
        assertEquals("Inconnu", capture.getValue().getNom());
    }

    @Test
    void createsNarrativeCharactersWithoutLocalSheetsAndUpdatesPlayerStatus() throws Exception {
        var ajout = mock(AjoutPersonnageUseCase.class);
        var modification = mock(ModifierTypePersonnageUseCase.class);
        var mvc = MockMvcBuilders.standaloneSetup(new PersonnageController(ajout, new PersonnageMapperImpl(), modification))
                .setControllerAdvice(new ErreurModeleHandler()).build();
        String id = "11111111-1111-1111-1111-111111111111";
        String personnageId = "22222222-2222-2222-2222-222222222222";
        assertEquals(400, mvc.perform(post("/aventure/" + id + "/personnage").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Arthur\",\"estJoueur\":true}")).andReturn().getResponse().getStatus());
        verifyNoInteractions(ajout);
        assertEquals(400, mvc.perform(post("/aventure/" + id + "/personnage").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Arthur\",\"estJoueur\":true,\"fiche\":{\"systemeJeu\":\"DND_5E_2024\",\"niveau\":1}}"))
                .andReturn().getResponse().getStatus());
        verifyNoInteractions(ajout);
        assertEquals(200, mvc.perform(post("/aventure/" + id + "/personnage").contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Arthur\",\"estJoueur\":false}")).andReturn().getResponse().getStatus());
        var personnage = ArgumentCaptor.forClass(Personnage.class);
        verify(ajout).execute(eq(UUID.fromString(id)), personnage.capture());
        assertFalse(personnage.getValue().estJoueur());
        assertNull(personnage.getValue().getFiche());
        String url = "/aventure/" + id + "/personnage/" + personnageId + "/type";
        assertEquals(200, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{\"estJoueur\":false}")).andReturn().getResponse().getStatus());
        verify(modification).execute(UUID.fromString(id), UUID.fromString(personnageId), false);
        assertEquals(400, mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andReturn().getResponse().getStatus());
        verifyNoMoreInteractions(modification);
    }
}
