package aventure.solo.moteur.oracle.persistence.entity;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "scene")
public class SceneEntity {

    @Id
    @GeneratedValue
    private UUID id;

    @Enumerated(EnumType.STRING)
    private aventure.solo.value.MaitriseScene maitrise;
    private Integer chaosAvant;
    private Integer chaosApres;
    public aventure.solo.value.MaitriseScene getMaitrise() { return maitrise; }
    public void setMaitrise(aventure.solo.value.MaitriseScene maitrise) { this.maitrise = maitrise; }
    public Integer getChaosAvant() { return chaosAvant; }
    public void setChaosAvant(Integer valeur) { chaosAvant = valeur; }
    public Integer getChaosApres() { return chaosApres; }
    public void setChaosApres(Integer valeur) { chaosApres = valeur; }

    @ElementCollection
    @CollectionTable(name = "scene_passage", joinColumns = @JoinColumn(name = "scene_id"))
    @OrderColumn(name = "position")
    private java.util.List<PassageNarratifEmbeddable> passages = new java.util.ArrayList<>();
    public java.util.List<PassageNarratifEmbeddable> getPassages() { return passages; }
    public void setPassages(java.util.List<PassageNarratifEmbeddable> passages) { this.passages = passages; }
    private String titre;

    @Lob
    private String description;

    private int numero;

    @ManyToOne
    @JoinColumn(name = "aventure_id")
    private AventureEntity aventure;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public int getNumero() {
        return numero;
    }

    public void setNumero(int numero) {
        this.numero = numero;
    }

    public AventureEntity getAventure() {
        return aventure;
    }

    public void setAventure(AventureEntity aventure) {
        this.aventure = aventure;
    }
}