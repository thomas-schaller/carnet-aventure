package aventure.solo.controller;

import aventure.solo.application.GererFichesPersonnageUseCase;
import aventure.solo.mapper.PersonnageMapperImpl;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CreationFicheControllerTest {
    private final String payload = """
            {"systemeJeu":"DND_5E_2024","niveau":1,"creationValidee":true,
             "creation":{
               "identite":{"classe":"GUERRIER","origine":"SOLDAT","espece":"NAIN","methode":"STANDARD",
                            "equipement":"Choix du livre","aptitudes":"Défense et bottes d’arme","outils":"Jeu de dés"},
               "scoresBase":{"FORCE":15,"DEXTERITE":14,"CONSTITUTION":13,"INTELLIGENCE":8,"SAGESSE":10,"CHARISME":12},
               "ajustements":{"FORCE":2,"CONSTITUTION":1},"rangs":{},
               "selections":{"competencesClasse":["PERCEPTION","SURVIE"],"langues":["NAIN","ELFIQUE"]}}}
            """;

    @Test
    void previewsJsonChoicesAndRejectsAnInvalidClassEvenIfTheClientClaimsValidation() throws Exception {
        var useCase = mock(GererFichesPersonnageUseCase.class);
        var controller = new FichePersonnageController(useCase, new PersonnageMapperImpl());
        var mvc = MockMvcBuilders.standaloneSetup(controller).setControllerAdvice(new ErreurModeleHandler()).build();
        var preview = mvc.perform(post("/aventure/fiches/apercu").contentType(MediaType.APPLICATION_JSON).content(payload)).andReturn().getResponse();
        assertEquals(200, preview.getStatus());
        assertTrue(preview.getContentAsString().contains("\"classe\":\"GUERRIER\""));
        assertTrue(preview.getContentAsString().contains("\"FORCE\":17"));
        assertTrue(preview.getContentAsString().contains("\"erreursCreation\":[]"));
        verifyNoInteractions(useCase);
        var invalid = mvc.perform(put("/aventure/11111111-1111-1111-1111-111111111111/personnage/22222222-2222-2222-2222-222222222222/fiche")
                .contentType(MediaType.APPLICATION_JSON).content(payload.replace("GUERRIER", "INVALIDE"))).andReturn().getResponse();
        assertEquals(400, invalid.getStatus());
        verifyNoInteractions(useCase);
    }
}
