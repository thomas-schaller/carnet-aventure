package aventure.solo.model.creation;

import aventure.solo.value.SystemeJeu;
import java.util.*;
import static aventure.solo.model.creation.CatalogueCreation.*;

/** Contrôle les choix de création et calcule les scores. La progression se gère séparément. */
public final class ReglesCreation {
    private ReglesCreation() { }
    public record Resultat(List<String> erreurs, Map<String, Integer> caracteristiques,
                           Map<String, Integer> competences, Map<String, Integer> derivees) { }
    private static void verifier(boolean condition, String message, List<String> erreurs) {
        if (!condition) erreurs.add(message);
    }
    private static boolean choixDistincts(List<String> choix, int nombre, Collection<String> autorises) {
        return choix.size() == nombre && new HashSet<>(choix).size() == nombre && autorises.containsAll(choix);
    }
    private static void texte(ChoixCreation c, String cle, String libelle, List<String> erreurs) {
        verifier(!c.choix(cle).isBlank(), libelle + " : champ obligatoire.", erreurs);
    }
    public static Resultat calculer(SystemeJeu systeme, ChoixCreation c) {
        List<String> erreurs = new ArrayList<>();
        Map<String, Integer> attributs = new LinkedHashMap<>(), competences = new LinkedHashMap<>(), derivees = new LinkedHashMap<>();
        if (c == null) return new Resultat(List.of("Complétez le parcours de création du système."), Map.of(), Map.of(), Map.of());
        if (systeme == SystemeJeu.DND_5E_2024) dnd(c, erreurs, attributs, competences, derivees);
        else anneau(c, erreurs, attributs, competences, derivees);
        texte(c, "equipement", "Équipement initial", erreurs);
        texte(c, "aptitudes", "Aptitudes, dons et choix particuliers", erreurs);
        return new Resultat(List.copyOf(erreurs), Map.copyOf(attributs), Map.copyOf(competences), Map.copyOf(derivees));
    }

    private static final Map<String, String> ATTRIBUT_COMPETENCE = Map.ofEntries(
            Map.entry("ATHLETISME", "FORCE"), Map.entry("ACROBATIES", "DEXTERITE"), Map.entry("ESCAMOTAGE", "DEXTERITE"), Map.entry("DISCRETION", "DEXTERITE"),
            Map.entry("ARCANES", "INTELLIGENCE"), Map.entry("HISTOIRE", "INTELLIGENCE"), Map.entry("INVESTIGATION", "INTELLIGENCE"), Map.entry("NATURE", "INTELLIGENCE"), Map.entry("RELIGION", "INTELLIGENCE"),
            Map.entry("DRESSAGE", "SAGESSE"), Map.entry("INTUITION", "SAGESSE"), Map.entry("MEDECINE", "SAGESSE"), Map.entry("PERCEPTION", "SAGESSE"), Map.entry("SURVIE", "SAGESSE"),
            Map.entry("TROMPERIE", "CHARISME"), Map.entry("INTIMIDATION", "CHARISME"), Map.entry("REPRESENTATION", "CHARISME"), Map.entry("PERSUASION", "CHARISME"));

    private static void dnd(ChoixCreation c, List<String> erreurs, Map<String, Integer> a, Map<String, Integer> skills, Map<String, Integer> d) {
        var classe = CLASSES.stream().filter(x -> x.id().equals(c.choix("classe"))).findFirst().orElse(null);
        var origine = ORIGINES.stream().filter(x -> x.id().equals(c.choix("origine"))).findFirst().orElse(null);
        verifier(classe != null, "Choisissez une classe D&D 2024.", erreurs);
        verifier(origine != null, "Choisissez un historique D&D 2024.", erreurs);
        verifier(ESPECES.contains(c.choix("espece")), "Choisissez une espèce D&D 2024.", erreurs);
        var noms = SystemeJeu.DND_5E_2024.getCaracteristiques();
        boolean scoresComplets = c.scoresBase().keySet().equals(new HashSet<>(noms));
        verifier(scoresComplets, "Les six caractéristiques de base sont obligatoires.", erreurs);
        String methode = c.choix("methode");
        verifier(List.of("STANDARD", "ACHAT", "DES").contains(methode), "Choisissez la méthode de caractéristiques.", erreurs);
        if (scoresComplets) {
            List<Integer> scores = c.scoresBase().values().stream().sorted().toList();
            if (methode.equals("STANDARD")) verifier(scores.equals(List.of(8, 10, 12, 13, 14, 15)), "Répartissez une fois chacun les scores 15, 14, 13, 12, 10, 8.", erreurs);
            if (methode.equals("ACHAT")) {
                int[] couts = {0, 1, 2, 3, 4, 5, 7, 9};
                boolean plage = scores.stream().allMatch(v -> v >= 8 && v <= 15);
                verifier(plage && scores.stream().mapToInt(v -> v >= 8 && v <= 15 ? couts[v - 8] : 100).sum() == 27,
                        "L’achat de caractéristiques utilise exactement 27 points, avec des scores de 8 à 15.", erreurs);
            }
            if (methode.equals("DES")) {
                boolean desValides = true;
                List<Integer> resultats = new ArrayList<>();
                for (String nom : noms) {
                    var des = c.selection("des_" + nom);
                    try {
                        List<Integer> valeurs = des.stream().map(Integer::parseInt).sorted().toList();
                        if (valeurs.size() != 4 || valeurs.stream().anyMatch(v -> v < 1 || v > 6)) desValides = false;
                        else resultats.add(valeurs.subList(1, 4).stream().mapToInt(Integer::intValue).sum());
                    } catch (NumberFormatException exception) { desValides = false; }
                }
                verifier(desValides && resultats.stream().sorted().toList().equals(scores), "Consignez six jets de 4d6 ; les scores doivent correspondre aux trois meilleurs dés de chaque jet.", erreurs);
            }
        }
        if (origine != null) {
            List<Integer> bonus = c.ajustements().values().stream().filter(v -> v != 0).sorted().toList();
            verifier(origine.caracteristiques().containsAll(c.ajustements().keySet())
                            && (bonus.equals(List.of(1, 2)) || bonus.equals(List.of(1, 1, 1))),
                    "L’historique autorise +2/+1 sur deux caractéristiques ou +1 sur ses trois caractéristiques.", erreurs);
        }
        for (String nom : noms) {
            if (c.scoresBase().containsKey(nom)) {
                int score = c.scoresBase().get(nom) + c.ajustements().getOrDefault(nom, 0);
                verifier(score >= 3 && score <= 20, "Valeur de création invalide pour " + nom + ".", erreurs);
                a.put(nom, score);
                d.put("MOD_" + nom, Math.floorDiv(score - 10, 2));
            }
        }
        var toutes = SystemeJeu.DND_5E_2024.getCompetences();
        Set<String> maitrises = new HashSet<>();
        if (origine != null) maitrises.addAll(origine.competences());
        var classeSkills = c.selection("competencesClasse");
        if (classe != null) {
            verifier(choixDistincts(classeSkills, classe.nombreCompetences(), classe.competences()),
                    "Choisissez " + classe.nombreCompetences() + " compétences distinctes autorisées par la classe.", erreurs);
            verifier(Collections.disjoint(classeSkills, maitrises), "Les compétences de classe doivent compléter celles de l’historique.", erreurs);
            maitrises.addAll(classeSkills);
        }
        String espece = c.choix("espece");
        int nombreEspece = COMPETENCES_ESPECES.containsKey(espece) ? 1 : 0;
        var skillsEspece = c.selection("competencesEspece");
        verifier(choixDistincts(skillsEspece, nombreEspece, COMPETENCES_ESPECES.getOrDefault(espece, List.of())),
                "Vérifiez la compétence supplémentaire de l’espèce (humain ou elfe).", erreurs);
        verifier(Collections.disjoint(skillsEspece, maitrises), "La compétence d’espèce doit être nouvelle.", erreurs);
        maitrises.addAll(skillsEspece);
        int nombreMaitrisesDon = (origine != null && origine.don().equals("Doué") ? 3 : 0)
                + (espece.equals("HUMAIN") && c.choix("donHumain").equals("Doué") ? 3 : 0);
        var maitrisesDon = c.selection("maitrisesDon");
        verifier(maitrisesDon.size() == nombreMaitrisesDon && new HashSet<>(maitrisesDon).size() == nombreMaitrisesDon
                && maitrisesDon.stream().allMatch(n -> toutes.contains(n) || (n.startsWith("OUTIL:") && n.length() > 6)),
                "Le don Doué accorde trois maîtrises de compétences ou d’outils par acquisition.", erreurs);
        verifier(Collections.disjoint(maitrisesDon, maitrises), "Les maîtrises de don doivent être nouvelles.", erreurs);
        maitrisesDon.stream().filter(toutes::contains).forEach(maitrises::add);
        var expertise = c.selection("expertises");
        verifier(choixDistincts(expertise, c.choix("classe").equals("ROUBLARD") ? 2 : 0, maitrises), "Le roublard choisit deux expertises parmi ses compétences maîtrisées.", erreurs);
        verifier(choixDistincts(c.selection("langues"), 2, LANGUES.subList(1, LANGUES.size())), "Choisissez deux langues distinctes en plus du commun.", erreurs);
        if (espece.equals("HUMAIN")) {
            verifier(DONS_ORIGINE.contains(c.choix("donHumain")), "Choisissez le don d’origine supplémentaire de l’humain.", erreurs);
            verifier(origine == null || !origine.don().equals(c.choix("donHumain")) || c.choix("donHumain").equals("Doué"),
                    "Ce don d’origine ne peut pas être acquis deux fois.", erreurs);
        }
        if (LIGNAGES.containsKey(espece)) verifier(LIGNAGES.get(espece).contains(c.choix("lignage")), "Choisissez une ascendance ou un lignage de cette espèce.", erreurs);
        texte(c, "outils", "Maîtrises d’outils", erreurs);
        if (!List.of("BARBARE", "GUERRIER", "MOINE", "ROUBLARD").contains(c.choix("classe"))
                || List.of("ACOLYTE", "SAGE", "GUIDE").contains(c.choix("origine")) || List.of("ELFE", "GNOME", "TIEFFELIN").contains(espece) || c.choix("donHumain").startsWith("Initié à la magie")) {
            texte(c, "sorts", "Sorts et tours de magie initiaux", erreurs);
        }
        for (String skill : toutes) skills.put(skill, d.getOrDefault("MOD_" + ATTRIBUT_COMPETENCE.get(skill), 0)
                + (maitrises.contains(skill) ? 2 : 0) + (expertise.contains(skill) ? 2 : 0));
        if (List.of("CLERC", "DRUIDE").contains(c.choix("classe"))) {
            verifier(List.of("MARTIAL", "MAGIQUE").contains(c.choix("ordre")), "Choisissez l’ordre divin ou primordial (martial ou magique).", erreurs);
            if (c.choix("ordre").equals("MAGIQUE")) {
                int bonus = Math.max(1, d.getOrDefault("MOD_SAGESSE", 0));
                skills.computeIfPresent("ARCANES", (k, v) -> v + bonus);
                skills.computeIfPresent(c.choix("classe").equals("CLERC") ? "RELIGION" : "NATURE", (k, v) -> v + bonus);
            }
        }
        d.put("BONUS_MAITRISE", 2);
        d.put("INITIATIVE", d.getOrDefault("MOD_DEXTERITE", 0)
                + ((origine != null && origine.don().equals("Vigilant")) || (espece.equals("HUMAIN") && c.choix("donHumain").equals("Vigilant")) ? 2 : 0));
        d.put("PERCEPTION_PASSIVE", 10 + skills.get("PERCEPTION"));
        if (classe != null) {
            d.put("PV_INITIAUX", classe.deVie() + d.getOrDefault("MOD_CONSTITUTION", 0) + (espece.equals("NAIN") ? 1 : 0)
                    + ((origine != null && origine.don().equals("Robuste")) || (espece.equals("HUMAIN") && c.choix("donHumain").equals("Robuste")) ? 2 : 0));
            for (String nom : noms) d.put("SAUVEGARDE_" + nom, d.getOrDefault("MOD_" + nom, 0) + (classe.sauvegardes().contains(nom) ? 2 : 0));
        }

    }

    private static void anneau(ChoixCreation c, List<String> erreurs, Map<String, Integer> a, Map<String, Integer> skills, Map<String, Integer> d) {
        var culture = CULTURES.stream().filter(x -> x.id().equals(c.choix("culture"))).findFirst().orElse(null);
        var vocation = VOCATIONS.stream().filter(x -> x.id().equals(c.choix("vocation"))).findFirst().orElse(null);
        verifier(culture != null, "Choisissez une culture héroïque.", erreurs);
        verifier(vocation != null, "Choisissez une vocation.", erreurs);
        if (culture == null || vocation == null) return;
        List<String> noms = SystemeJeu.ANNEAU_UNIQUE_V2.getCaracteristiques();
        List<Integer> attributs = noms.stream().map(n -> c.scoresBase().getOrDefault(n, 0)).toList();
        verifier(c.scoresBase().size() == 3 && culture.attributs().contains(attributs), "Choisissez une des six répartitions d’attributs de la culture.", erreurs);
        if (culture.id().equals("DUNEDAIN")) verifier(c.ajustements().size() == 1 && noms.containsAll(c.ajustements().keySet())
                && c.ajustements().values().iterator().next() == 1, "Le Rôdeur du Nord augmente un attribut de 1.", erreurs);
        else verifier(c.ajustements().isEmpty(), "Cette culture ne donne pas de point d’attribut supplémentaire.", erreurs);
        for (String nom : noms) {
            int valeur = c.scoresBase().getOrDefault(nom, 0) + c.ajustements().getOrDefault(nom, 0);
            a.put(nom, valeur);
            d.put("SR_" + nom, 20 - valeur);
        }
        skills.putAll(culture.competences());
        List<String> armes = c.selection("armes");
        verifier(armes.size() == 2 && new HashSet<>(armes).size() == 2 && culture.armes().contains(armes.get(0)) && ARMES.containsAll(armes),
                "Choisissez une compétence de combat culturelle au rang 2 et une autre au rang 1.", erreurs);
        ARMES.forEach(n -> skills.put(n, 0));
        if (armes.size() == 2 && ARMES.containsAll(armes)) { skills.put(armes.get(0), 2); skills.put(armes.get(1), 1); }
        verifier(choixDistincts(c.selection("favoriCulture"), 1, culture.favoris()), "Choisissez la compétence favorite culturelle.", erreurs);
        verifier(choixDistincts(c.selection("favorisVocation"), 2, vocation.favoris()), "Choisissez deux compétences favorites de vocation.", erreurs);
        verifier(Collections.disjoint(c.selection("favoriCulture"), c.selection("favorisVocation")), "Les compétences favorites de vocation doivent être nouvelles.", erreurs);
        int cout = 0;
        for (var entry : c.rangs().entrySet()) {
            int depart = skills.getOrDefault(entry.getKey(), 0), fin = entry.getValue();
            boolean combat = ARMES.contains(entry.getKey());
            verifier(skills.containsKey(entry.getKey()) && fin >= depart && fin <= (combat ? 3 : 4), "Rang de création invalide : " + entry.getKey(), erreurs);
            if (fin >= depart && fin <= 4) {
                for (int rang = depart + 1; rang <= fin; rang++) cout += combat ? 2 * rang : (rang == 4 ? 5 : rang);
                skills.put(entry.getKey(), fin);
            }
        }
        verifier(cout == 10, "Dépensez les 10 points d’expérience antérieure (actuellement " + cout + ").", erreurs);
        d.put("EXPERIENCE_DEPENSEE", cout);
        verifier(choixDistincts(c.selection("particularites"), 2, culture.particularites()), "Choisissez deux particularités distinctes de la culture.", erreurs);
        verifier(VERTUS.contains(c.choix("vertu")), "Choisissez une vertu initiale.", erreurs);
        if (c.choix("vertu").equals("MAITRISE")) verifier(choixDistincts(c.selection("favorisVertu"), 2, COMPETENCES_AU), "La vertu Maîtrise donne deux compétences favorites.", erreurs);
        if (c.choix("vertu").equals("PROUESSE")) verifier(noms.contains(c.choix("attributProuesse")), "La vertu Prouesse réduit un seuil d’attribut de 1.", erreurs);
        verifier(RECOMPENSES.contains(c.choix("typeRecompense")), "Choisissez une récompense initiale.", erreurs);
        texte(c, "recompense", "Récompense initiale et équipement concerné", erreurs);
        try { verifier(Integer.parseInt(c.choix("age")) > 0, "L’âge du héros doit être positif.", erreurs); }
        catch (NumberFormatException exception) { erreurs.add("Renseignez l’âge du héros en années."); }
        d.put("ENDURANCE", a.get("CORPS") + culture.endurance());
        d.put("ESPOIR", a.get("COEUR") + culture.espoir());
        d.put("PARADE", a.get("ESPRIT") + culture.parade());
        if (c.choix("vertu").equals("ASSURANCE")) d.compute("ESPOIR", (k, v) -> v + 2);
        if (c.choix("vertu").equals("RESISTANCE")) d.compute("ENDURANCE", (k, v) -> v + 2);
        if (c.choix("vertu").equals("VIVACITE")) d.compute("PARADE", (k, v) -> v + 1);
        if (c.choix("vertu").equals("PROUESSE") && noms.contains(c.choix("attributProuesse"))) d.compute("SR_" + c.choix("attributProuesse"), (k, v) -> v - 1);
        d.put("VAILLANCE", 1); d.put("SAGESSE", 1);
    }
}
