package aventure.solo.model;

import java.util.UUID;
import aventure.solo.value.MaitriseScene;

public class Scene {

    private MaitriseScene maitrise;
    private Integer chaosAvant;
    private Integer chaosApres;
    public MaitriseScene getMaitrise() { return maitrise; }
    public void setMaitrise(MaitriseScene maitrise) { this.maitrise = maitrise; }
    public Integer getChaosAvant() { return chaosAvant; }
    public Integer getChaosApres() { return chaosApres; }
    public void setBilan(MaitriseScene maitrise, int avant, int apres) {
        if (maitrise == null || avant < 1 || avant > 9 || apres != maitrise.ajuster(avant)) {
            throw new IllegalArgumentException("Le bilan de maîtrise et de chaos est invalide.");
        }
        this.maitrise = maitrise; chaosAvant = avant; chaosApres = apres;
    }

    private java.util.List<PassageNarratif> passages = java.util.List.of();
    public java.util.List<PassageNarratif> getPassages() { return passages; }
    public void setPassages(java.util.List<PassageNarratif> passages) {
        this.passages = passages == null ? java.util.List.of() : java.util.List.copyOf(passages);
    }
    private UUID id;

    public UUID getId() { return id; }

    public void setId(UUID id) { this.id = id; }

    private final String titre;
    private final String description;
    private int numeroScene = 1;

    public Scene(String titre, String description )
    {
        this.titre=titre;
        this.description=description;
    }

    public String getTitre() {
        return titre;
    }

    public String getDescription() {
        return description;
    }

    public int getNumeroScene() {
    return numeroScene;
    }

    public void setNumeroScene(int numeroScene) {
        this.numeroScene=numeroScene;
    }

}
