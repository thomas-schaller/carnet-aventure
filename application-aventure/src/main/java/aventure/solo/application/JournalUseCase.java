package aventure.solo.application;

import aventure.solo.model.*;
import aventure.solo.moteur.oracle.model.FateQuestion;
import aventure.solo.moteur.oracle.model.evenement.RandomEvent;
import aventure.solo.moteur.oracle.model.value.Odds;
import aventure.solo.moteur.oracle.port.*;
import aventure.solo.port.AventureRepository;
import aventure.solo.port.TestsPersonnages;
import aventure.solo.port.LanceurDes;
import aventure.solo.value.MaitriseScene;
import java.time.*;
import java.util.*;
import java.util.function.IntUnaryOperator;

public class JournalUseCase {
    public enum ContexteMots { INITIALISATION, JOURNAL, CREATION_SCENE }
    public record Vue(int numeroScene, int chaos, List<EntreeJournal> entrees, String resume) { }
    public record Commande(UUID id, int numeroScene, EntreeJournal.Type type, String contenu,
                           String formule, Odds probabilite, UUID personnageId, Boolean resolution,
                           TestsPersonnages.Demande choix, String tableMots, ContexteMots contexteMots, String secondeTableMots,
                           List<List<Integer>> desTest, UUID ficheId, PassageNarratif passage) {
        public Commande(UUID id, int numeroScene, EntreeJournal.Type type, String contenu, String formule,
                        Odds probabilite, UUID personnageId, Boolean resolution, TestsPersonnages.Demande choix,
                        String tableMots, ContexteMots contexteMots, String secondeTableMots, List<List<Integer>> desTest, UUID ficheId) {
            this(id, numeroScene, type, contenu, formule, probabilite, personnageId, resolution, choix,
                    tableMots, contexteMots, secondeTableMots, desTest, ficheId, null);
        }
        public Commande(UUID id, int numeroScene, EntreeJournal.Type type, String contenu, String formule,
                        Odds probabilite, UUID personnageId, Boolean resolution, TestsPersonnages.Demande choix,
                        String tableMots, ContexteMots contexteMots, String secondeTableMots) {
            this(id, numeroScene, type, contenu, formule, probabilite, personnageId, resolution, choix,
                    tableMots, contexteMots, secondeTableMots, null, null, null);
        }
        public Commande { resolution = Boolean.TRUE.equals(resolution); }
    }
    public record CreationScene(UUID id, int numeroScene, String titre, String description, MaitriseScene maitrise, List<PassageNarratif> passages) {
        public CreationScene(UUID id, int numeroScene, String titre, String description, MaitriseScene maitrise) {
            this(id, numeroScene, titre, description, maitrise, null);
        }
    }
    private final AventureRepository repository;
    private final FateOracle oracle;
    private final RandomEventGenerator evenements;
    private final IntUnaryOperator de;
    private final Clock horloge;
    private final GenerateurMotsUseCase mots;
    private TestsPersonnages tests;
    private LanceurDes des;
    public JournalUseCase avecLanceurDes(LanceurDes des) { this.des = des; return this; }
    public JournalUseCase avecTestsPersonnages(TestsPersonnages tests) {
        this.tests = tests; return this;
    }

    public JournalUseCase(AventureRepository repository, FateOracle oracle, RandomEventGenerator evenements, GenerateurMotsUseCase mots) {
        this(repository, oracle, evenements, mots, faces -> java.util.concurrent.ThreadLocalRandom.current().nextInt(1, faces + 1), Clock.systemUTC());
    }
    public JournalUseCase(AventureRepository repository, FateOracle oracle, RandomEventGenerator evenements, GenerateurMotsUseCase mots,
                          IntUnaryOperator de, Clock horloge) {
        this.repository = repository; this.oracle = oracle; this.evenements = evenements;
        this.de = de; this.horloge = horloge; this.mots = mots;
    }
    private Aventure charger(UUID id) {
        return repository.findById(id).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
    }
    public Vue lire(UUID id) { return vue(charger(id)); }

    // Sérialise les commandes du journal dans cette instance, y compris les reprises après erreur réseau.
    public synchronized Vue enregistrer(UUID aventureId, Commande commande) {
        if (commande == null || commande.id() == null || commande.type() == null) {
            throw new IllegalArgumentException("Une commande identifiée est obligatoire.");
        }
        var aventure = charger(aventureId);
        if (dejaExecutee(aventure, commande.id())) return vue(aventure);
        verifierNumero(aventure, commande.numeroScene());
        if (commande.type() != EntreeJournal.Type.TEST_SCENE
                && !(commande.type() == EntreeJournal.Type.MOTS && commande.contexteMots() == ContexteMots.INITIALISATION)) {
            verifierInitialisation(aventure);
        }
        if (commande.desTest() != null && (commande.type() != EntreeJournal.Type.ACTION_PJ || !commande.resolution()))
            throw new IllegalArgumentException("Dés réservés aux tests de personnage.");
        var details = new LinkedHashMap<String, String>();
        String contenu;
        PassageNarratif passage = null;
        RandomEvent evenement = null;
        switch (commande.type()) {
            case MOTS -> {
                if (commande.tableMots() == null || commande.contexteMots() == null) {
                    throw new IllegalArgumentException("Choisissez la table et le contexte de génération des mots.");
                }
                var paire = mots.generer(commande.tableMots(), commande.secondeTableMots());
                details.put("table", paire.table1()); details.put("secondeTable", paire.table2());
                details.put("contexte", commande.contexteMots().name()); details.put("urlGenerateur", paire.url());
                details.put("mot1", paire.mot1()); details.put("mot2", paire.mot2());
                contenu = "Mots de l’oracle (" + paire.table1() + " / " + paire.table2() + ") : " + paire.mot1() + " — " + paire.mot2();
            }
            case DIALOGUE, DESCRIPTION -> {
                var saisie = commande.passage();
                if (saisie == null || !saisie.type().name().equals(commande.type().name()))
                    throw new IllegalArgumentException("Le passage doit correspondre au type d’entrée.");
                passage = new PassageNarratif(commande.id(), saisie.type(), saisie.texte(), saisie.personnageId(), null, saisie.image(), saisie.texteLibre(), saisie.texteRiche())
                        .identifier(aventure.getPersonnages(), List.of());
                contenu = passage.type() == PassageNarratif.Type.DIALOGUE
                        ? passage.nom() + " : « - " + passage.texte() + " »" : passage.texte();
            }
            case NOTE -> contenu = texte(commande.contenu());
            case DES -> {
                var jet = JetDes.lancer(commande.formule(), des);
                contenu = jet.decrire();
                details.put("formule", jet.expression()); details.put("des", jet.resultats().toString());
                details.put("modificateur", "" + jet.modificateur()); details.put("total", "" + jet.total());
            }
            case ORACLE -> {
                var question = texte(commande.contenu());
                if (commande.probabilite() == null) throw new IllegalArgumentException("Choisissez la probabilité de la réponse oui.");
                var reponse = oracle.ask(new FateQuestion(question, commande.probabilite()), aventure.getChaosFactor());
                contenu = question + " → " + reponse;
                details.put("question", question); details.put("probabilite", commande.probabilite().name());
                details.put("chaos", "" + aventure.getChaosFactor()); details.put("oui", "" + reponse.yes());
                details.put("exceptionnel", "" + reponse.exceptional()); details.put("evenementAleatoire", "" + reponse.randomEvent());
                if (reponse.randomEvent()) evenement = generer(aventure);
            }
            case ACTION_PJ -> {
                var action = texte(commande.contenu());
                var personnage = aventure.getPersonnages().stream()
                        .filter(p -> p.getId() != null && p.getId().equals(commande.personnageId())).findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Sélectionnez un personnage de cette aventure."));
                details.put("personnageId", personnage.getId().toString()); details.put("personnage", personnage.getNom());
                details.put("estJoueur", "" + personnage.estJoueur());
                details.put("action", action); details.put("resolution", "" + commande.resolution());
                contenu = personnage.getNom() + " : " + action;
                if (commande.resolution()) {
                    var reference = referenceTest(personnage);
                    if (!reference.id().equals(commande.ficheId()) || commande.choix() == null || commande.choix().options() == null || commande.desTest() == null)
                        throw new IllegalArgumentException("La fiche, le test préparé et les dés sont obligatoires.");
                    var resultat = tests.resoudre(reference, new TestsPersonnages.Resolution(commande.choix(), commande.desTest()));
                    details.putAll(resultat.details());
                    details.put("ficheId", reference.id().toString());
                    details.put("versionCreationFiche", Long.toString(commande.choix().version()));
                    details.put("urlGestionPersonnage", reference.urlService());
                    details.put("test", commande.choix().test());
                    details.put("options", commande.choix().options().toString());
                    details.put("desBruts", commande.desTest().toString());
                    details.put("origineJet", personnage.estJoueur() ? "JOUEUR" : "AUTOMATIQUE");
                    if (resultat.total() != null) details.put("total", resultat.total().toString());
                    if (resultat.reussite() != null) details.put("reussite", resultat.reussite().toString());
                    contenu += "\n" + resultat.description();
                } else if (commande.formule() != null && !commande.formule().isBlank()) {
                    var jet = JetDes.lancer(commande.formule(), des);
                    details.put("formule", jet.expression()); details.put("des", jet.resultats().toString());
                    details.put("total", "" + jet.total()); contenu += "\n" + jet.decrire();
                }
            }
            case EVENEMENT_ALEATOIRE -> {
                evenement = generer(aventure);
                contenu = decrire(evenement);
                details.putAll(detailsEvenement(evenement));
                evenement = null;
            }
            case TEST_SCENE -> {
                if (aventure.getJournal().stream().anyMatch(e -> e.numeroScene() == commande.numeroScene() && e.type() == EntreeJournal.Type.TEST_SCENE)) {
                    throw new IllegalArgumentException("Le début de cette scène a déjà été testé ; son résultat reste dans le journal.");
                }
                int jet = de.applyAsInt(10);
                String resultat = jet > aventure.getChaosFactor() ? "PREVUE" : jet % 2 == 0 ? "INTERROMPUE" : "ALTEREE";
                details.put("des", "" + jet); details.put("chaos", "" + aventure.getChaosFactor()); details.put("resultat", resultat);
                var attente = texte(commande.contenu()); details.put("scenePrevue", attente);
                contenu = attente + "\nTest de scène : d10 = " + jet + ", chaos " + aventure.getChaosFactor()
                        + " → scène " + switch (resultat) { case "PREVUE" -> "prévue"; case "ALTEREE" -> "altérée"; default -> "interrompue"; };
                if (resultat.equals("INTERROMPUE")) evenement = generer(aventure);
            }
            default -> throw new IllegalArgumentException("Cette opération ne peut pas être ajoutée manuellement au journal.");
        }
        // Préparer tous les résultats avant de modifier l’agrégat : une erreur de génération ne laisse pas de demi-opération.
        var entrees = new ArrayList<EntreeJournal>();
        entrees.add(new EntreeJournal(commande.id(), horloge.instant(), commande.numeroScene(), commande.type(), contenu, details, passage));
        if (evenement != null) {
            var liees = new LinkedHashMap<>(detailsEvenement(evenement)); liees.put("origineId", commande.id().toString());
            entrees.add(new EntreeJournal(UUID.nameUUIDFromBytes((commande.id() + ":evenement").getBytes(java.nio.charset.StandardCharsets.UTF_8)),
                    horloge.instant(), commande.numeroScene(), EntreeJournal.Type.EVENEMENT_ALEATOIRE, decrire(evenement), liees));
        }
        entrees.forEach(aventure::ajouterEntreeJournal);
        repository.save(aventure);
        return vue(aventure);
    }

    private ReferenceFiche referenceTest(Personnage personnage) {
        if (personnage.getReferenceFiche() == null)
            throw new IllegalArgumentException("Une fiche externe finalisée est obligatoire.");
        if (tests == null) throw new IllegalStateException("Le gestionnaire de personnages n’est pas configuré.");
        return personnage.getReferenceFiche();
    }

    private ReferenceFiche referenceTest(UUID aventureId, UUID personnageId) {
        var aventure = charger(aventureId);
        return referenceTest(aventure.getPersonnages().stream()
                .filter(p -> personnageId.equals(p.getId())).findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Personnage introuvable dans cette aventure.")));
    }

    public TestsPersonnages.Catalogue catalogueTests(UUID aventureId, UUID personnageId) {
        var reference = referenceTest(aventureId, personnageId);
        return tests.catalogue(reference);
    }

    public TestsPersonnages.Preparation preparerTest(UUID aventureId, UUID personnageId, TestsPersonnages.Demande demande) {
        var reference = referenceTest(aventureId, personnageId);
        return tests.preparer(reference, demande);
    }

    public record ResultatDes(UUID id, int numeroScene, int faces, List<Integer> valeurs,
                              Integer modificateur, Long total) { }

    /** Le moteur a déjà joué. Le carnet vérifie et conserve cet instantané. */
    public synchronized Vue enregistrerDes(UUID aventureId, ResultatDes jet) {
        if (jet == null || jet.id() == null || jet.valeurs() == null || jet.valeurs().isEmpty()
                || jet.valeurs().size() > 100 || jet.modificateur() == null || jet.total() == null
                || !Set.of(4, 6, 8, 10, 12, 20, 100).contains(jet.faces())) {
            throw new IllegalArgumentException("Résultat de dés incomplet ou invalide.");
        }
        int minimum = jet.faces() == 10 || jet.faces() == 100 ? 0 : 1;
        long total = jet.modificateur();
        for (Integer valeur : jet.valeurs()) {
            if (valeur == null || valeur < minimum || valeur >= minimum + jet.faces()) {
                throw new IllegalArgumentException("Valeur de dé hors limites.");
            }
            total += valeur;
        }
        if (total != jet.total()) throw new IllegalArgumentException("Total du lancer incohérent.");
        var aventure = charger(aventureId);
        if (dejaExecutee(aventure, jet.id())) return vue(aventure);
        verifierNumero(aventure, jet.numeroScene());
        verifierInitialisation(aventure);
        String formule = jet.valeurs().size() + "d" + jet.faces()
                + (jet.modificateur() == 0 ? "" : (jet.modificateur() > 0 ? "+" : "") + jet.modificateur());
        var details = Map.of("formule", formule, "des", jet.valeurs().toString(),
                "modificateur", jet.modificateur().toString(), "total", jet.total().toString());
        aventure.ajouterEntreeJournal(new EntreeJournal(jet.id(), horloge.instant(), jet.numeroScene(),
                EntreeJournal.Type.DES, formule + " : " + jet.valeurs() + " → " + total, details));
        repository.save(aventure);
        return vue(aventure);
    }

    public synchronized Vue creerScene(UUID aventureId, CreationScene creation) {
        if (creation == null || creation.id() == null) throw new IllegalArgumentException("La création doit être identifiée.");
        var aventure = charger(aventureId);
        if (dejaExecutee(aventure, creation.id())) return vue(aventure);
        verifierNumero(aventure, creation.numeroScene());
        verifierInitialisation(aventure);
        String titre = texte(creation.titre());
        if (titre.length() > 255) throw new IllegalArgumentException("Le titre est limité à 255 caractères.");
        if (creation.description() == null || creation.description().length() > 1000000) {
            throw new IllegalArgumentException("Le résumé est obligatoire et limité à un million de caractères.");
        }
        if (creation.maitrise() == null) throw new IllegalArgumentException("Indiquez le degré de maîtrise de la scène par les PJ.");
        int chaosAvant = aventure.getChaosFactor(), chaosApres = creation.maitrise().ajuster(chaosAvant);
        aventure.ajouterEntreeJournal(new EntreeJournal(creation.id(), horloge.instant(), creation.numeroScene(),
                EntreeJournal.Type.CREATION_SCENE, "Scène créée : " + titre + " — " + creation.maitrise().getLibelle()
                + " ; chaos " + chaosAvant + " → " + chaosApres,
                Map.of("maitrise", creation.maitrise().name(), "chaosAvant", "" + chaosAvant, "chaosApres", "" + chaosApres)));
        var scene = new Scene(titre, creation.description()); scene.setMaitrise(creation.maitrise());
        var originaux = aventure.getJournal().stream().filter(e -> e.numeroScene() == creation.numeroScene()
                && e.type() != EntreeJournal.Type.CREATION_SCENE).map(e -> e.passage() != null ? e.passage()
                : new PassageNarratif(e.id(), PassageNarratif.Type.DESCRIPTION, e.contenu(), null, null, null, true)).toList();
        scene.setPassages(creation.passages() == null
                ? aventure.getJournal().stream().filter(e -> e.numeroScene() == creation.numeroScene()).map(EntreeJournal::passage).filter(Objects::nonNull).toList()
                : PassageNarratif.preparer(creation.passages(), aventure.getPersonnages(), originaux));
        aventure.creerScene(scene);
        repository.save(aventure);
        return vue(aventure);
    }
    private static boolean dejaExecutee(Aventure aventure, UUID id) { return aventure.getJournal().stream().anyMatch(e -> e.id().equals(id)); }
    private static void verifierInitialisation(Aventure aventure) {
        if (aventure.getJournal().stream().noneMatch(e -> e.numeroScene() == aventure.getNumeroSceneEnPreparation()
                && e.type() == EntreeJournal.Type.TEST_SCENE)) {
            throw new IllegalArgumentException("Testez le début de scène avant d’utiliser les autres outils du journal ou de créer la scène.");
        }
    }
    private static void verifierNumero(Aventure aventure, int numero) {
        if (numero != aventure.getNumeroSceneEnPreparation()) throw new IllegalArgumentException("La scène en préparation a changé. Rechargez le journal.");
    }
    private RandomEvent generer(Aventure aventure) { return evenements.generate(aventure.getObjectifs(), aventure.getGroupes()); }
    private static Map<String, String> detailsEvenement(RandomEvent event) {
        return Map.of("focus", event.focus().name(), "mot1", event.meaning().mot1(), "mot2", event.meaning().mot2(), "cible", event.cible().decrire());
    }
    private static String decrire(RandomEvent event) {
        String focus = switch (event.focus()) {
            case REMOTE_EVENT -> "Événement distant"; case AMBIGUOUS_EVENT -> "Événement ambigu";
            case INTRODUCE_NEW_NPC -> "Nouveau PNJ"; case NPC_ACTION -> "Action d’un PNJ";
            case NPC_NEGATIVE -> "Conséquence négative pour un PNJ"; case NPC_POSITIVE -> "Conséquence positive pour un PNJ";
            case PC_NEGATIVE -> "Conséquence négative pour un PJ"; case PC_POSITIVE -> "Conséquence positive pour un PJ";
            case MOVE_TOWARD_THREAD -> "Avancée d’une intrigue"; case MOVE_AWAY_FROM_THREAD -> "Recul d’une intrigue";
            case CLOSE_THREAD -> "Clôture d’une intrigue"; case CURRENT_CONTEXT -> "Contexte actuel";
        };
        return focus + " " + event.cible().decrire() + " — " + event.meaning();
    }
    private static String texte(String value) {
        if (value == null || value.isBlank() || value.length() > 10000) throw new IllegalArgumentException("Le texte est obligatoire et limité à 10 000 caractères.");
        return value.trim();
    }
    private static Vue vue(Aventure aventure) {
        int numero = aventure.getNumeroSceneEnPreparation();
        String resume = aventure.getJournal().stream().filter(e -> e.numeroScene() == numero && e.passage() == null)
                .map(e -> "<p>" + echapper(e.contenu()).replace("\n", "<br>") + "</p>")
                .collect(java.util.stream.Collectors.joining("\n"));
        return new Vue(numero, aventure.getChaosFactor(), aventure.getJournal(), resume);
    }
    private static String echapper(String texte) {
        return texte.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
    }
}

