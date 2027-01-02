package aventure.solo.model;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/** Instantané immuable d'un fait de jeu, conservé même après la création de la scène. */
public record EntreeJournal(UUID id, Instant date, int numeroScene, Type type,
                            String contenu, Map<String, String> donnees, PassageNarratif passage) {
    public EntreeJournal(UUID id, Instant date, int numeroScene, Type type, String contenu, Map<String, String> donnees) {
        this(id, date, numeroScene, type, contenu, donnees, null);
    }
    public enum Type { NOTE, ORACLE, DES, ACTION_PJ, EVENEMENT_ALEATOIRE, TEST_SCENE, CREATION_SCENE, MOTS, DIALOGUE, DESCRIPTION }

    public EntreeJournal {
        if (id == null || date == null || type == null || numeroScene < 1) {
            throw new IllegalArgumentException("Une entrée du journal doit être identifiée, datée et associée à une scène.");
        }
        if (contenu == null || contenu.isBlank() || contenu.length() > 20000) {
            throw new IllegalArgumentException("Le contenu du journal est obligatoire et limité à 20 000 caractères.");
        }
        // PostgreSQL et H2 conservent les timestamps à la microseconde.
        date = date.truncatedTo(java.time.temporal.ChronoUnit.MICROS);
        contenu = contenu.trim();
        donnees = donnees == null ? Map.of() : Map.copyOf(donnees);
    }
}
