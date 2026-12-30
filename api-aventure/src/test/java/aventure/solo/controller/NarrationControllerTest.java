package aventure.solo.controller;

import aventure.solo.application.*;
import aventure.solo.model.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.MaitriseScene;
import org.junit.jupiter.api.*;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class NarrationControllerTest {
    private final UUID aventureId = UUID.randomUUID();
    private final Aventure aventure = new Aventure("Voyage", 5);
    private final Personnage inconnu = new Personnage("", "Un voyageur");
    private final AventureRepository repository = mock(AventureRepository.class);
    private final JournalUseCase journal = new JournalUseCase(repository, null, null, null, faces -> 10, Clock.systemUTC());
    private MockMvc mvc;
    private final String url = "/aventure/" + aventureId;

    @BeforeEach
    void setup() {
        inconnu.setId(UUID.randomUUID()); aventure.ajouterGroupe(inconnu);
        when(repository.findById(aventureId)).thenReturn(Optional.of(aventure));
        mvc = MockMvcBuilders.standaloneSetup(new JournalController(journal),
                new InformationsPersonnageController(new ModifierInformationsPersonnageUseCase(repository)))
                .setControllerAdvice(new ErreurModeleHandler()).build();
    }
    private int poster(String type, UUID id, UUID personnage, String image) throws Exception {
        String passage = """
                {"id":"%s","numeroScene":1,"type":"%s","passage":{
                "id":"%s","type":"%s","texte":"Bonjour <script>","personnageId":%s,"nom":"Faux nom","image":%s}}
                """.formatted(id, type, id, type, personnage == null ? "null" : "\"" + personnage + "\"", image == null ? "null" : "\"" + image + "\"");
        return mvc.perform(post(url + "/journal").contentType(MediaType.APPLICATION_JSON).content(passage)).andReturn().getResponse().getStatus();
    }
    private void initialiser() {
        journal.enregistrer(aventureId, new JournalUseCase.Commande(UUID.randomUUID(), 1, EntreeJournal.Type.TEST_SCENE,
                "Le départ", null, null, null, false, null, null, null, null));
    }
    @Test
    void keepsSnapshotNamesAfterNamingAndSceneCreationAndRetriesWithoutDuplicates() throws Exception {
        initialiser();
        UUID premier = UUID.randomUUID();
        assertEquals(200, poster("DIALOGUE", premier, inconnu.getId(), null));
        assertEquals("Inconnu", aventure.getJournal().getLast().passage().nom());
        assertEquals(200, mvc.perform(put(url + "/personnage/" + inconnu.getId() + "/nom")
                .contentType(MediaType.APPLICATION_JSON).content("{\"texte\":\"Éloi\"}")).andReturn().getResponse().getStatus());
        assertEquals(200, poster("DIALOGUE", premier, inconnu.getId(), null));
        assertEquals(2, aventure.getJournal().size());
        assertEquals("Inconnu", aventure.getJournal().getLast().passage().nom());
        assertEquals(200, poster("DIALOGUE", UUID.randomUUID(), inconnu.getId(), null));
        assertEquals("Éloi", aventure.getJournal().getLast().passage().nom());
        assertEquals(200, poster("DESCRIPTION", UUID.randomUUID(), null, "data:image/png;base64,iVBORw0KGgo="));
        assertFalse(journal.lire(aventureId).resume().contains("Bonjour"));
        var recit = new ArrayList<PassageNarratif>();
        recit.add(new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DESCRIPTION, "Nous arrivons.", null, null, null, true));
        aventure.getJournal().stream().map(EntreeJournal::passage).filter(Objects::nonNull).forEach(recit::add);
        recit.add(new PassageNarratif(UUID.randomUUID(), PassageNarratif.Type.DESCRIPTION, "Le combat commence.", null, null, null, true));
        journal.creerScene(aventureId, new JournalUseCase.CreationScene(UUID.randomUUID(), 1, "Rencontre", "", MaitriseScene.MAITRISEE, recit));
        assertEquals(recit, aventure.getScenes().getFirst().getPassages());
        var scene = aventure.getScenes().getFirst(); scene.setId(UUID.randomUUID());
        assertEquals(List.of("Inconnu", "Éloi"), scene.getPassages().stream().filter(p -> p.type() == PassageNarratif.Type.DIALOGUE).map(PassageNarratif::nom).toList());
        var modification = new Scene("Rencontre revue", "Nouveau résumé"); modification.setPassages(scene.getPassages());
        new ModifierSceneUseCase(repository).execute(aventureId, scene.getId(), modification);
        assertEquals("Inconnu", aventure.getScenes().getFirst().getPassages().get(1).nom());
    }
    @Test
    void refusesUninitializedForeignSpeakersAndInvalidImagesWithoutSaving() throws Exception {
        assertEquals(400, poster("DIALOGUE", UUID.randomUUID(), inconnu.getId(), null));
        initialiser(); clearInvocations(repository);
        assertEquals(400, poster("DIALOGUE", UUID.randomUUID(), UUID.randomUUID(), null));
        assertEquals(400, poster("DESCRIPTION", UUID.randomUUID(), null, "data:image/png;base64,AAAA"));
        assertEquals(1, aventure.getJournal().size()); verify(repository, never()).save(any());
    }
}
