package aventure.solo.controller;

import aventure.solo.application.JournalUseCase;
import aventure.solo.application.GenerateurMotsUseCase;
import aventure.solo.port.ConfigurationGenerateurMotsRepository;
import aventure.solo.model.*;
import aventure.solo.moteur.oracle.model.FateAnswer;
import aventure.solo.moteur.oracle.model.evenement.*;
import aventure.solo.moteur.oracle.model.value.FocusEvenement;
import aventure.solo.moteur.oracle.port.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.port.GenerateurMotsClient;
import aventure.solo.value.SystemeJeu;
import org.junit.jupiter.api.*;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.time.*;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class JournalControllerTest {
    private final AventureRepository repository = mock(AventureRepository.class);
    private final GenerateurMotsClient mots = mock(GenerateurMotsClient.class);
    private final FateOracle oracle = mock(FateOracle.class);
    private final RandomEventGenerator evenements = mock(RandomEventGenerator.class);
    private final Aventure aventure = new Aventure("Voyage", 5);
    private final UUID aventureId = UUID.randomUUID();
    private final String url = "/aventure/" + aventureId + "/journal";
    private MockMvc mvc;
    private UUID pjId;
    @BeforeEach
    void setup() {
        aventure.setSystemeJeu(SystemeJeu.DND_5E_2024);
        var p = new Personnage("Arthur", "Roi"); pjId = UUID.randomUUID(); p.setId(pjId);
        p.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of("FORCE", 16), Map.of("ATHLETISME", 5)));
        p.setEstJoueur(true); aventure.ajouterGroupe(p);
        when(repository.findById(aventureId)).thenReturn(Optional.of(aventure));
        when(mots.listerTables(anyString())).thenReturn(List.of("action1", "action2", "description1", "description2"));
        when(oracle.ask(any(), anyInt())).thenReturn(new FateAnswer(true, false, true));
        when(evenements.generate(anyList(), anyList())).thenReturn(new RandomEvent(FocusEvenement.CURRENT_CONTEXT,
                new SignificationEvenement("Trouver", "Danger"), new CibleVide()));
        mvc = MockMvcBuilders.standaloneSetup(new JournalController(new JournalUseCase(repository, oracle, evenements,
                new GenerateurMotsUseCase(mock(ConfigurationGenerateurMotsRepository.class), mots, "http://localhost:8080"),
                faces -> 2, Clock.fixed(Instant.parse("2026-12-10T10:00:00Z"), ZoneOffset.UTC)).avecLanceurDes((faces, quantite, mod) -> java.util.Collections.nCopies(quantite, 2))))
                .setControllerAdvice(new ErreurModeleHandler()).build();
    }
    private String commande(String type, String champs) {
        return "{\"id\":\"" + UUID.randomUUID() + "\",\"numeroScene\":1,\"type\":\"" + type + "\"" + champs + "}";
    }
    private void initialiser() throws Exception {
        postCommande(commande("TEST_SCENE", ",\"contenu\":\"Traverser le pont\""), 200);
    }
    private void postCommande(String corps, int statut) throws Exception {
        var response = mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(corps)).andReturn().getResponse();
        assertEquals(statut, response.getStatus(), response.getContentAsString());
    }
    @Test
    void savesEveryKindOfEntryAndSnapshotsRelatedRandomEventsAndResumesWithoutRerolling() throws Exception {
        initialiser();
        assertEquals("INTERROMPUE", aventure.getJournal().get(0).donnees().get("resultat"));
        assertEquals(EntreeJournal.Type.EVENEMENT_ALEATOIRE, aventure.getJournal().get(1).type());
        postCommande(commande("NOTE", ",\"contenu\":\"<script>note</script>\""), 200);
        assertTrue(mvc.perform(get(url)).andReturn().getResponse().getContentAsString().contains("&lt;script&gt;"));
        var jet = commande("DES", ",\"formule\":\"2d6+3\"");
        postCommande(jet, 200); postCommande(jet, 200);
        assertEquals(4, aventure.getJournal().size()); assertEquals("7", aventure.getJournal().get(3).donnees().get("total"));
        postCommande(commande("ORACLE", ",\"contenu\":\"Le pont est-il sûr ?\",\"probabilite\":\"EVEN\""), 200);
        assertEquals(6, aventure.getJournal().size()); assertEquals("true", aventure.getJournal().get(4).donnees().get("oui"));
        assertEquals(EntreeJournal.Type.EVENEMENT_ALEATOIRE, aventure.getJournal().get(5).type());
        assertEquals(aventure.getJournal().get(4).id().toString(), aventure.getJournal().get(5).donnees().get("origineId"));
        postCommande(commande("ACTION_PJ", ",\"contenu\":\"Observe le pont\",\"personnageId\":\"" + pjId + "\",\"formule\":\"1d20\""), 200);
        postCommande(commande("ACTION_PJ", ",\"contenu\":\"Escalade\",\"personnageId\":\"" + pjId
                + "\",\"resolution\":true"), 400);
        postCommande(commande("TEST_SCENE", ",\"contenu\":\"Recommencer\""), 400);
        postCommande(commande("EVENEMENT_ALEATOIRE", ""), 200);
        assertEquals(8, aventure.getJournal().size());
    }
    @Test
    void createsAnEditedSceneWithoutDeletingHistoryAndRejectsLateEntriesForTheOldScene() throws Exception {
        initialiser();
        postCommande(commande("NOTE", ",\"contenu\":\"Le départ\""), 200);
        String creation = "{\"id\":\"" + UUID.randomUUID() + "\",\"numeroScene\":1,\"titre\":\"Départ\",\"description\":\"<p>Résumé modifié</p>\",\"maitrise\":\"MAITRISEE\"}";
        for (int i = 0; i < 2; i++) {
            assertEquals(200, mvc.perform(post(url + "/scene").contentType(MediaType.APPLICATION_JSON).content(creation)).andReturn().getResponse().getStatus());
        }
        assertEquals(1, aventure.getScenes().size());
        assertEquals(4, aventure.getChaosFactor());
        assertEquals(5, aventure.getScenes().getFirst().getChaosAvant());
        assertEquals(4, aventure.getScenes().getFirst().getChaosApres());
        assertEquals("<p>Résumé modifié</p>", aventure.getScenes().getFirst().getDescription());
        assertEquals(4, aventure.getJournal().size()); assertEquals(2, aventure.getNumeroSceneEnPreparation());
        postCommande(commande("NOTE", ",\"contenu\":\"Ancienne scène\""), 400);
        assertEquals(4, aventure.getJournal().size());
        postCommande(commande("NOTE", ",\"contenu\":\"La suite\"").replace("numeroScene\":1", "numeroScene\":2"), 400);
        postCommande(commande("TEST_SCENE", ",\"contenu\":\"La scène suivante\"").replace("numeroScene\":1", "numeroScene\":2"), 200);
        postCommande(commande("NOTE", ",\"contenu\":\"La suite\"").replace("numeroScene\":1", "numeroScene\":2"), 200);
        assertEquals(2, aventure.getJournal().getLast().numeroScene());
    }
    @Test
    void rejectsInvalidInputAndForeignOrNonPlayerCharactersWithoutSaving() throws Exception {
        initialiser();
        clearInvocations(repository);
        for (String corps : List.of(commande("NOTE", ",\"contenu\":\" \""), commande("DES", ",\"formule\":\"0d6\""),
                commande("ORACLE", ",\"contenu\":\"Question ?\""),
                commande("ACTION_PJ", ",\"contenu\":\"Action\",\"personnageId\":\"" + UUID.randomUUID() + "\""),
                commande("CREATION_SCENE", ",\"contenu\":\"Fausse création\""))) postCommande(corps, 400);
        assertEquals(2, aventure.getJournal().size()); verify(repository, never()).save(any());
        assertEquals(404, mvc.perform(get("/aventure/" + UUID.randomUUID() + "/journal")).andReturn().getResponse().getStatus());
    }
    @Test
    void requiresSceneInitializationBeforeAnyOtherCommandOrSceneCreation() throws Exception {
        for (String type : List.of("NOTE", "ORACLE", "DES", "ACTION_PJ", "EVENEMENT_ALEATOIRE")) {
            postCommande(commande(type, ",\"contenu\":\"Un événement\",\"formule\":\"1d20\",\"probabilite\":\"EVEN\""), 400);
        }
        String creation = "{\"id\":\"" + UUID.randomUUID() + "\",\"numeroScene\":1,\"titre\":\"Départ\",\"description\":\"Résumé\"}";
        assertEquals(400, mvc.perform(post(url + "/scene").contentType(MediaType.APPLICATION_JSON).content(creation)).andReturn().getResponse().getStatus());
        assertTrue(aventure.getScenes().isEmpty()); assertTrue(aventure.getJournal().isEmpty());
        verify(repository, never()).save(any()); verifyNoInteractions(oracle, evenements);
        postCommande(commande("TEST_SCENE", ",\"contenu\":\" \""), 400);
        assertTrue(aventure.getJournal().isEmpty());
        String test = commande("TEST_SCENE", ",\"contenu\":\"Traverser le pont\"");
        postCommande(test, 200); postCommande(test, 200);
        assertEquals(2, aventure.getJournal().size());
        postCommande(commande("NOTE", ",\"contenu\":\"La traversée commence\""), 200);
        assertEquals(3, aventure.getJournal().size());
    }

    @Test
    void recordsOracleWordsBeforeInitializationAndInSceneReviewAndRetriesWithoutDuplicateDraws() throws Exception {
        when(mots.genererMot("http://localhost:8080", "action1")).thenReturn("Explorer");
        when(mots.genererMot("http://localhost:8080", "action2")).thenReturn("Danger");
        String inspiration = commande("MOTS", ",\"tableMots\":\"action1\",\"secondeTableMots\":\"action2\",\"contexteMots\":\"INITIALISATION\"");
        postCommande(inspiration, 200); postCommande(inspiration, 200);
        assertEquals(1, aventure.getJournal().size());
        assertEquals("Explorer", aventure.getJournal().getFirst().donnees().get("mot1"));
        assertEquals("INITIALISATION", aventure.getJournal().getFirst().donnees().get("contexte"));
        verify(mots).genererMot("http://localhost:8080", "action1"); verify(mots).genererMot("http://localhost:8080", "action2");
        postCommande(commande("NOTE", ",\"contenu\":\"Encore trop tôt\""), 400);
        postCommande(commande("MOTS", ",\"tableMots\":\"action1\",\"secondeTableMots\":\"action2\",\"contexteMots\":\"JOURNAL\""), 400);
        initialiser();
        when(mots.genererMot("http://localhost:8080", "description1")).thenReturn("Sombre");
        when(mots.genererMot("http://localhost:8080", "description2")).thenThrow(new IllegalStateException("Indisponible"));
        clearInvocations(repository);
        String revue = commande("MOTS", ",\"tableMots\":\"description1\",\"secondeTableMots\":\"description2\",\"contexteMots\":\"CREATION_SCENE\"");
        postCommande(revue, 503);
        assertEquals(3, aventure.getJournal().size()); verify(repository, never()).save(any());
        doReturn("Fragile").when(mots).genererMot("http://localhost:8080", "description2");
        postCommande(revue, 200);
        assertEquals(4, aventure.getJournal().size());
        assertEquals("description1", aventure.getJournal().getLast().donnees().get("table"));
        assertEquals("CREATION_SCENE", aventure.getJournal().getLast().donnees().get("contexte"));
        String creation = "{\"id\":\"" + UUID.randomUUID() + "\",\"numeroScene\":1,\"titre\":\"Départ\",\"description\":\"Résumé\"}";
        assertEquals(400, mvc.perform(post(url + "/scene").contentType(MediaType.APPLICATION_JSON).content(creation)).andReturn().getResponse().getStatus());
        assertEquals(5, aventure.getChaosFactor()); assertTrue(aventure.getScenes().isEmpty());
        creation = creation.replace("\"description\":\"Résumé\"", "\"description\":\"Résumé\",\"maitrise\":\"HORS_CONTROLE\"");
        assertEquals(200, mvc.perform(post(url + "/scene").contentType(MediaType.APPLICATION_JSON).content(creation)).andReturn().getResponse().getStatus());
        assertEquals(6, aventure.getChaosFactor());
        assertEquals("5", aventure.getJournal().getLast().donnees().get("chaosAvant"));
        assertEquals("6", aventure.getJournal().getLast().donnees().get("chaosApres"));
    }

    @Test
    void conserveLeResultatExterneUneSeuleFoisEtRefuseUneSceneIneligible() throws Exception {
        String jet = """
                {"id":"%s","numeroScene":1,"faces":100,"valeurs":[0,99],"modificateur":-2,"total":97}
                """.formatted(UUID.randomUUID());
        posterDes(jet, 400);
        initialiser();
        int avant = aventure.getJournal().size();
        posterDes(jet.replace("97", "98"), 400);
        posterDes(jet.replace("[0,99]", "[-1,100]"), 400);
        posterDes(jet.replace("Scene\":1", "Scene\":2"), 400);
        posterDes(jet, 200);
        posterDes(jet, 200);
        assertEquals(avant + 1, aventure.getJournal().size());
        var entree = aventure.getJournal().getLast();
        assertEquals(EntreeJournal.Type.DES, entree.type());
        assertEquals(Map.of("formule", "2d100-2", "des", "[0, 99]", "modificateur", "-2", "total", "97"), entree.donnees());
    }

    @Test
    void reportsCatalogueVersionConflictsToTheFrontend() throws Exception {
        var useCase = mock(JournalUseCase.class);
        when(useCase.preparerTest(eq(aventureId), eq(pjId), any()))
                .thenThrow(new aventure.solo.port.TestsPersonnages.CataloguePerime());
        var controller = MockMvcBuilders.standaloneSetup(new JournalController(useCase)).build();
        var response = controller.perform(post(url + "/personnages/" + pjId + "/tests/prepare")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"version":12,"test":"opaque","options":{}}
                        """)).andReturn().getResponse();
        assertEquals(409, response.getStatus());
    }

    private void posterDes(String jet, int statut) throws Exception {
        var response = mvc.perform(post(url + "/des").contentType(MediaType.APPLICATION_JSON).content(jet))
                .andReturn().getResponse();
        assertEquals(statut, response.getStatus(), response.getContentAsString());
    }
}

