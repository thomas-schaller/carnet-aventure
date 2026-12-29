package aventure.solo.port;

import aventure.solo.model.ReferenceFiche;
import java.util.List;
import java.util.Map;

/** Contrat de délégation : aucune règle de jeu ne réside dans le carnet. */
public interface TestsPersonnages {
    class CataloguePerime extends RuntimeException {
        public CataloguePerime() {
            super("Le catalogue de tests a changé.");
        }
    }

    record Choix(String valeur, String libelle) {}
    record Option(String id, String libelle, String type, String defaut, Integer minimum, Integer maximum, List<Choix> choix, Boolean avancee) {
        public Option {
            avancee = Boolean.TRUE.equals(avancee);
        }
        public Option(String id, String libelle, String type, String defaut, Integer minimum, Integer maximum, List<Choix> choix) {
            this(id, libelle, type, defaut, minimum, maximum, choix, false);
        }
    }
    record Definition(String id, String libelle, String categorie, List<Option> options) {}
    record Catalogue(long version, List<Definition> tests) {}
    record Demande(long version, String test, Map<String, String> options) {}
    record Groupe(int faces, int quantity) {}
    record Preparation(long version, String test, List<Groupe> groupes) {}
    record Resultat(Integer total, Boolean reussite, String description, Map<String, String> details) {}
    record Resolution(Demande demande, List<List<Integer>> des) {}

    Catalogue catalogue(ReferenceFiche reference);
    Preparation preparer(ReferenceFiche reference, Demande demande);
    Resultat resoudre(ReferenceFiche reference, Resolution resolution);
}
