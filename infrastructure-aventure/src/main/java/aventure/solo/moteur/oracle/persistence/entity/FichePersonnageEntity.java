package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.value.SystemeJeu;
import jakarta.persistence.*;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "fiche_personnage")
public class FichePersonnageEntity {
    @Id @GeneratedValue
    private UUID id;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SystemeJeu systemeJeu;
    private int niveau;
    private Boolean creationValidee = false;
    private Boolean progression = false;
    public boolean isProgression() { return Boolean.TRUE.equals(progression); }
    public void setProgression(boolean valeur) { progression = valeur; }
    @ElementCollection
    @CollectionTable(name = "fiche_creation_identite", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "cle") @Column(name = "valeur", length = 10000)
    private Map<String, String> creationIdentite = new LinkedHashMap<>();
    @ElementCollection
    @CollectionTable(name = "fiche_creation_scores", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "cle") @Column(name = "valeur")
    private Map<String, Integer> creationScores = new LinkedHashMap<>();
    @ElementCollection
    @CollectionTable(name = "fiche_creation_ajustements", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "cle") @Column(name = "valeur")
    private Map<String, Integer> creationAjustements = new LinkedHashMap<>();
    @ElementCollection
    @CollectionTable(name = "fiche_creation_rangs", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "cle") @Column(name = "valeur")
    private Map<String, Integer> creationRangs = new LinkedHashMap<>();
    @ElementCollection
    @CollectionTable(name = "fiche_creation_selections", joinColumns = @JoinColumn(name = "fiche_id"))
    @OrderColumn(name = "position")
    private java.util.List<SelectionCreation> creationSelections = new java.util.ArrayList<>();

    @Embeddable
    public static class SelectionCreation {
        private String categorie;
        private String valeur;
        public SelectionCreation() { }
        public SelectionCreation(String categorie, String valeur) { this.categorie = categorie; this.valeur = valeur; }
    }

    public boolean isCreationValidee() { return Boolean.TRUE.equals(creationValidee); }
    public void setCreationValidee(boolean valeur) { this.creationValidee = valeur; }
    public aventure.solo.model.creation.ChoixCreation getCreation() {
        if (creationIdentite.isEmpty() && creationScores.isEmpty() && creationAjustements.isEmpty() && creationRangs.isEmpty() && creationSelections.isEmpty()) return null;
        Map<String, java.util.List<String>> selections = new LinkedHashMap<>();
        for (var choix : creationSelections) selections.computeIfAbsent(choix.categorie, k -> new java.util.ArrayList<>()).add(choix.valeur);
        return new aventure.solo.model.creation.ChoixCreation(creationIdentite, creationScores, creationAjustements, creationRangs, selections);
    }
    public void setCreation(aventure.solo.model.creation.ChoixCreation creation) {
        creationIdentite.clear(); creationScores.clear(); creationAjustements.clear(); creationRangs.clear(); creationSelections.clear();
        if (creation == null) return;
        creationIdentite.putAll(creation.identite()); creationScores.putAll(creation.scoresBase());
        creationAjustements.putAll(creation.ajustements()); creationRangs.putAll(creation.rangs());
        creation.selections().forEach((cle, valeurs) -> valeurs.forEach(v -> creationSelections.add(new SelectionCreation(cle, v))));
    }
    @ElementCollection
    @CollectionTable(name = "fiche_caracteristiques", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "nom")
    @Column(name = "valeur", nullable = false)
    private Map<String, Integer> caracteristiques = new LinkedHashMap<>();
    @ElementCollection
    @CollectionTable(name = "fiche_competences", joinColumns = @JoinColumn(name = "fiche_id"))
    @MapKeyColumn(name = "nom")
    @Column(name = "valeur", nullable = false)
    private Map<String, Integer> competences = new LinkedHashMap<>();

    public UUID getId() { return id; }
    public SystemeJeu getSystemeJeu() { return systemeJeu; }
    public void setSystemeJeu(SystemeJeu systemeJeu) { this.systemeJeu = systemeJeu; }
    public int getNiveau() { return niveau; }
    public void setNiveau(int niveau) { this.niveau = niveau; }
    public Map<String, Integer> getCaracteristiques() { return caracteristiques; }
    public void setCaracteristiques(Map<String, Integer> valeurs) { this.caracteristiques = valeurs; }
    public Map<String, Integer> getCompetences() { return competences; }
    public void setCompetences(Map<String, Integer> valeurs) { this.competences = valeurs; }
}
