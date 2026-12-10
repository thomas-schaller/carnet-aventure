package aventure.solo.model;

import aventure.solo.value.StatutIntrigue;
import java.util.UUID;

/**
 * Une intrigue est une relation avec le joueur. Il peut s'agir d'un groupe, d'une quête, d'une tâche ou d'une mission,  que le joueur personnage souhaite poursuivre.
 * Une intrigue possède une description et un état.
 */
public class Intrigue {
    private UUID id;
    private int ponderation = 1;

    public int getPonderation() { return ponderation; }
    public void setPonderation(int ponderation) {
        if (ponderation < 1 || ponderation > 3) {
            throw new IllegalArgumentException("La pondération doit être comprise entre 1 et 3.");
        }
        this.ponderation = ponderation;
    }

    private String description;
    private StatutIntrigue statut = StatutIntrigue.ACTIVE;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public void valider() { valider(description, statut); }

    private static void valider(String description, StatutIntrigue statut) {
        if (description == null || description.isBlank() || description.length() > 5000) {
            throw new IllegalArgumentException("La description de l’intrigue est obligatoire et limitée à 5 000 caractères.");
        }
        if (statut == null) throw new IllegalArgumentException("Le statut de l’intrigue est obligatoire.");
    }

    public void modifier(String description, StatutIntrigue statut) {
        valider(description, statut);
        this.description = description;
        this.statut = statut;
    }

    public Intrigue(String description) {
        this.description = description;
    }

    public void setStatut(StatutIntrigue statut){
        this.statut=statut;
    }
    public String getDescription() {
        return description;
    }

    public StatutIntrigue getStatut() {
        return this.statut;
    }

    public void echouer() {
        statut = StatutIntrigue.FAILED;
    }

    public void terminer() {
        statut = StatutIntrigue.RESOLVED;
    }
}
