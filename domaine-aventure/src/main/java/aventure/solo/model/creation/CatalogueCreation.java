package aventure.solo.model.creation;

import aventure.solo.value.SystemeJeu;
import java.util.*;

/** Données de création : règles de base D&D 2024 et cultures du livre de base AU2. */
public final class CatalogueCreation {
    private CatalogueCreation() { }
    public record Classe(String id, String libelle, int deVie, int nombreCompetences, List<String> competences, List<String> sauvegardes) { }
    public record Origine(String id, String libelle, List<String> caracteristiques, List<String> competences, String don) { }
    public record Culture(String id, String libelle, List<List<Integer>> attributs, Map<String, Integer> competences,
                          List<String> favoris, List<String> armes, int endurance, int espoir, int parade, List<String> particularites) { }
    public record Vocation(String id, String libelle, List<String> favoris) { }
    public static List<String> mots(String texte) { return List.of(texte.split(" ")); }
    public static final List<String> COMPETENCES_AU = mots("PRESENCE INSPIRATION PERSUASION ATHLETISME VOYAGE DISCRETION VIGILANCE INTUITION INSPECTION CHASSE SOINS EXPLORATION CHANT COURTOISIE ENIGMES ARTISANAT ART_DE_LA_GUERRE CONNAISSANCES");
    public static final List<String> ARMES = mots("ARCS EPEES HACHES LANCES");
    public static final List<String> ESPECES = mots("AASIMAR DRAKEIDE ELFE GNOME GOLIATH HALFELIN HUMAIN NAIN ORC TIEFFELIN");
    public static final Map<String, List<String>> COMPETENCES_ESPECES = Map.of(
            "HUMAIN", SystemeJeu.DND_5E_2024.getCompetences(),
            "ELFE", mots("INTUITION PERCEPTION SURVIE"));
    public static final List<String> LANGUES = mots("COMMUN SIGNES_COMMUN DRACONIQUE NAIN ELFIQUE GEANT GNOME GOBELIN HALFELIN ORC");
    public static final List<String> DONS_ORIGINE = List.of("Vigilant", "Façonneur", "Guérisseur", "Chanceux", "Initié à la magie (clerc)", "Initié à la magie (druide)", "Initié à la magie (magicien)", "Musicien", "Sauvagerie martiale", "Doué", "Bagarreur de tavernes", "Robuste");
    public static final Map<String, List<String>> LIGNAGES = Map.of(
            "DRAKEIDE", mots("NOIR BLEU AIRAIN BRONZE CUIVRE OR VERT ROUGE ARGENT BLANC"),
            "ELFE", mots("HAUT_ELFE ELFE_DES_BOIS DROW"), "GNOME", mots("FORETS ROCHES"),
            "GOLIATH", mots("NUAGES FEU GIVRE COLLINES PIERRE TEMPETES"), "TIEFFELIN", mots("ABYSSAL CHTHONIEN INFERNAL"));
    public static final List<String> VERTUS = mots("ASSURANCE MAIN_FERME RESISTANCE MAITRISE VIVACITE PROUESSE");
    public static final List<String> RECOMPENSES = mots("AJUSTE FABRICATION_ASTUCIEUSE FEROCE CRUEL ACERE RENFORCE");
    public static final List<Classe> CLASSES = List.of(
        new Classe("BARBARE","Barbare",12,2,mots("DRESSAGE ATHLETISME INTIMIDATION NATURE PERCEPTION SURVIE"),mots("FORCE CONSTITUTION")),
        new Classe("BARDE","Barde",8,3,SystemeJeu.DND_5E_2024.getCompetences(),mots("DEXTERITE CHARISME")),
        new Classe("CLERC","Clerc",8,2,mots("HISTOIRE INTUITION MEDECINE PERSUASION RELIGION"),mots("SAGESSE CHARISME")),
        new Classe("DRUIDE","Druide",8,2,mots("ARCANES DRESSAGE INTUITION MEDECINE NATURE PERCEPTION RELIGION SURVIE"),mots("INTELLIGENCE SAGESSE")),
        new Classe("GUERRIER","Guerrier",10,2,mots("ACROBATIES DRESSAGE ATHLETISME HISTOIRE INTUITION INTIMIDATION PERSUASION PERCEPTION SURVIE"),mots("FORCE CONSTITUTION")),
        new Classe("MOINE","Moine",8,2,mots("ACROBATIES ATHLETISME HISTOIRE INTUITION RELIGION DISCRETION"),mots("FORCE DEXTERITE")),
        new Classe("PALADIN","Paladin",10,2,mots("ATHLETISME INTUITION INTIMIDATION MEDECINE PERSUASION RELIGION"),mots("SAGESSE CHARISME")),
        new Classe("RODEUR","Rôdeur",10,3,mots("DRESSAGE ATHLETISME INTUITION INVESTIGATION NATURE PERCEPTION DISCRETION SURVIE"),mots("FORCE DEXTERITE")),
        new Classe("ROUBLARD","Roublard",8,4,mots("ACROBATIES ATHLETISME TROMPERIE INTUITION INTIMIDATION INVESTIGATION PERCEPTION PERSUASION ESCAMOTAGE DISCRETION"),mots("DEXTERITE INTELLIGENCE")),
        new Classe("ENSORCELEUR","Ensorceleur",6,2,mots("ARCANES TROMPERIE INTUITION INTIMIDATION PERSUASION RELIGION"),mots("CONSTITUTION CHARISME")),
        new Classe("OCCULTISTE","Occultiste",8,2,mots("ARCANES TROMPERIE HISTOIRE INTIMIDATION INVESTIGATION NATURE RELIGION"),mots("SAGESSE CHARISME")),
        new Classe("MAGICIEN","Magicien",6,2,mots("ARCANES HISTOIRE INTUITION INVESTIGATION MEDECINE NATURE RELIGION"),mots("INTELLIGENCE SAGESSE")));
    public static final List<Origine> ORIGINES = List.of(
        new Origine("ACOLYTE","Acolyte",mots("INTELLIGENCE SAGESSE CHARISME"),mots("INTUITION RELIGION"),"Initié à la magie (clerc)"),
        new Origine("CRIMINEL","Criminel",mots("DEXTERITE CONSTITUTION INTELLIGENCE"),mots("ESCAMOTAGE DISCRETION"),"Vigilant"),
        new Origine("SAGE","Sage",mots("CONSTITUTION INTELLIGENCE SAGESSE"),mots("ARCANES HISTOIRE"),"Initié à la magie (magicien)"),
        new Origine("SOLDAT","Soldat",mots("FORCE DEXTERITE CONSTITUTION"),mots("ATHLETISME INTIMIDATION"),"Sauvagerie martiale"),
        new Origine("ARTISAN","Artisan",mots("FORCE DEXTERITE INTELLIGENCE"),mots("INVESTIGATION PERSUASION"),"Façonneur"),
        new Origine("ARTISTE","Artiste",mots("FORCE DEXTERITE CHARISME"),mots("ACROBATIES REPRESENTATION"),"Musicien"),
        new Origine("CHARLATAN","Charlatan",mots("DEXTERITE CONSTITUTION CHARISME"),mots("ESCAMOTAGE TROMPERIE"),"Doué"),
        new Origine("ERMITE","Ermite",mots("CONSTITUTION SAGESSE CHARISME"),mots("MEDECINE RELIGION"),"Guérisseur"),
        new Origine("FERMIER","Fermier",mots("FORCE CONSTITUTION SAGESSE"),mots("DRESSAGE NATURE"),"Robuste"),
        new Origine("GARDE","Garde",mots("FORCE INTELLIGENCE SAGESSE"),mots("ATHLETISME PERCEPTION"),"Vigilant"),
        new Origine("GUIDE","Guide",mots("DEXTERITE CONSTITUTION SAGESSE"),mots("DISCRETION SURVIE"),"Initié à la magie (druide)"),
        new Origine("MARCHAND","Marchand",mots("CONSTITUTION INTELLIGENCE CHARISME"),mots("DRESSAGE PERSUASION"),"Chanceux"),
        new Origine("MARIN","Marin",mots("FORCE DEXTERITE SAGESSE"),mots("ACROBATIES PERCEPTION"),"Bagarreur de tavernes"),
        new Origine("NOBLE","Noble",mots("FORCE INTELLIGENCE CHARISME"),mots("HISTOIRE PERSUASION"),"Doué"),
        new Origine("SCRIBE","Scribe",mots("DEXTERITE INTELLIGENCE SAGESSE"),mots("INVESTIGATION PERCEPTION"),"Doué"),
        new Origine("VOYAGEUR","Voyageur",mots("DEXTERITE SAGESSE CHARISME"),mots("DISCRETION INTUITION"),"Chanceux"));
    private static final Map<String, List<String>> PARTICULARITES = Map.of(
        "BARDIDE", List.of("Audacieux", "Ardent", "Beau", "Féroce", "Généreux", "Fier", "Grand", "Volontaire"),
        "NAIN", List.of("Rusé", "Féroce", "Altier", "Fier", "Secret", "Sévère", "Prudent", "Volontaire"),
        "ELFE", List.of("Beau", "Vue perçante", "Altier", "Joyeux", "Patient", "Subtil", "Vif", "Prudent"),
        "HOBBIT", List.of("Ardent", "Beau parleur", "Fidèle", "Honorable", "Curieux", "Vue perçante", "Joyeux", "Rustique"),
        "BREE", List.of("Rusé", "Beau parleur", "Fidèle", "Généreux", "Curieux", "Patient", "Rustique", "Sincère"),
        "DUNEDAIN", List.of("Audacieux", "Honorable", "Secret", "Sévère", "Subtil", "Vif", "Grand", "Sincère"));
    private static Culture culture(String id, String nom, String attributs, String rangs, String favoris, String armes, int endurance, int espoir, int parade) {
        List<List<Integer>> lignes = Arrays.stream(attributs.split(";")).map(l -> Arrays.stream(l.split(",")).map(Integer::parseInt).toList()).toList();
        String[] valeurs = rangs.split(" ");
        Map<String, Integer> competences = new LinkedHashMap<>();
        for (int i = 0; i < valeurs.length; i++) competences.put(COMPETENCES_AU.get(i), Integer.parseInt(valeurs[i]));
        return new Culture(id, nom, lignes, Map.copyOf(competences), mots(favoris), mots(armes), endurance, espoir, parade, PARTICULARITES.get(id));
    }
    public static final List<Culture> CULTURES = List.of(
        culture("BARDIDE","Bardides","5,7,2;4,7,3;5,6,3;4,6,4;5,5,4;6,6,2","1 2 3 1 1 0 0 2 1 2 0 1 1 2 0 1 2 1","INSPIRATION ATHLETISME","ARCS EPEES",20,8,12),
        culture("NAIN","Nains du Peuple de Durin","7,2,5;7,3,4;6,3,5;6,4,4;5,4,5;6,2,6","2 0 0 1 3 0 0 0 3 0 0 2 1 1 2 2 1 1","VOYAGE ARTISANAT","HACHES EPEES",22,8,10),
        culture("ELFE","Elfes du Lindon","5,2,7;4,3,7;5,3,6;4,4,6;5,4,5;6,2,6","2 1 0 2 0 3 2 0 0 2 1 0 2 0 0 2 0 3","CHANT CONNAISSANCES","ARCS LANCES",20,8,12),
        culture("HOBBIT","Hobbits de la Comté","3,6,5;3,7,4;2,7,5;4,6,4;4,5,5;2,6,6","0 0 2 0 0 3 2 2 0 0 1 0 2 2 3 1 0 0","DISCRETION COURTOISIE","ARCS EPEES",18,10,12),
        culture("BREE","Hommes de Bree","2,5,7;3,4,7;3,5,6;4,4,6;4,5,5;2,6,6","0 2 2 1 1 1 1 2 1 1 0 1 1 3 2 2 0 0","INTUITION ENIGMES","HACHES LANCES",20,10,10),
        culture("DUNEDAIN","Rôdeurs du Nord","7,5,2;7,4,3;6,5,3;6,4,4;5,5,4;6,6,2","1 0 0 2 2 2 2 0 1 2 2 2 0 0 0 0 2 2","CHASSE CONNAISSANCES","LANCES EPEES",20,6,14));
    public static final List<Vocation> VOCATIONS = List.of(
        new Vocation("CAPITAINE","Capitaine",mots("ART_DE_LA_GUERRE INSPIRATION PERSUASION")),
        new Vocation("CHAMPION","Champion",mots("ATHLETISME PRESENCE CHASSE")),
        new Vocation("MESSAGER","Messager",mots("COURTOISIE CHANT VOYAGE")),
        new Vocation("ERUDIT","Érudit",mots("ARTISANAT CONNAISSANCES ENIGMES")),
        new Vocation("CHASSEUR_TRESORS","Chasseur de trésors",mots("EXPLORATION INSPECTION DISCRETION")),
        new Vocation("PROTECTEUR","Protecteur",mots("VIGILANCE SOINS INTUITION")));
}
