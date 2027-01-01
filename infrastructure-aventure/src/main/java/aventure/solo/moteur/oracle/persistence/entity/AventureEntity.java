package aventure.solo.moteur.oracle.persistence.entity;
import aventure.solo.value.SystemeJeu;
import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "aventure")
public class AventureEntity {


    @Id
    @GeneratedValue
    private UUID id;

    @Convert(converter = SystemeJeuConverter.class)
    private SystemeJeu systemeJeu;

    public SystemeJeu getSystemeJeu() { return systemeJeu; }
    public void setSystemeJeu(SystemeJeu systemeJeu) { this.systemeJeu = systemeJeu; }

    private UUID universId;

    public UUID getUniversId() { return universId; }
    public void setUniversId(UUID universId) { this.universId = universId; }

    private String titre;

    private int chaosFactor;

    @Column(length = 5000)
    private String notes;

    @OneToMany(mappedBy = "aventure", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SceneEntity> scenes = new ArrayList<>();

    @OneToMany(mappedBy = "aventure", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ObjectifEntity> objectifs = new ArrayList<>();

    @OneToMany(mappedBy = "aventure", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PersonnageEntity> personnages = new ArrayList<>();

    @OneToMany(mappedBy = "aventure", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CommunauteEntity> communautes = new ArrayList<>();

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "aventure_id")
    @OrderColumn(name = "ordre")
    private List<EntreeJournalEntity> journal = new ArrayList<>();

    public List<EntreeJournalEntity> getJournal() { return journal; }
    public void setJournal(List<EntreeJournalEntity> journal) { this.journal = journal; }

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

    public int getChaosFactor() {
        return chaosFactor;
    }

    public void setChaosFactor(int chaosFactor) {
        this.chaosFactor = chaosFactor;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public List<SceneEntity> getScenes() {
        return scenes;
    }

    public void setScenes(List<SceneEntity> scenes) {
        this.scenes = scenes;
    }

    public List<ObjectifEntity> getObjectifs() {
        return objectifs;
    }

    public void setObjectifs(List<ObjectifEntity> objectifs) {
        this.objectifs = objectifs;
    }

    public List<PersonnageEntity> getPersonnages() {
        return personnages;
    }

    public void setPersonnages(List<PersonnageEntity> personnages) {
        this.personnages = personnages;
    }

    public List<CommunauteEntity> getCommunautes() {
        return communautes;
    }

    public void setCommunautes(List<CommunauteEntity> communautes) {
        this.communautes = communautes;
    }
}
