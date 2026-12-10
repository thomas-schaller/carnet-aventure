package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.value.TailleCommunaute;
import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
@Entity
@Table(name = "communaute")
public class CommunauteEntity {
    @Id
    @GeneratedValue
    private UUID id;
    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    private Integer ponderation = 1;
    public int getPonderation() { return ponderation == null ? 1 : ponderation; }
    public void setPonderation(int ponderation) { this.ponderation = ponderation; }

    @Lob
    private String image;
    private Double imageZoom;
    private Double imageX;
    private Double imageY;

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public Double getImageZoom() { return imageZoom; }
    public void setImageZoom(Double imageZoom) { this.imageZoom = imageZoom; }
    public Double getImageX() { return imageX; }
    public void setImageX(Double imageX) { this.imageX = imageX; }
    public Double getImageY() { return imageY; }
    public void setImageY(Double imageY) { this.imageY = imageY; }

    String nom;
    @Column(length = 2000)
    private String description;
    private TailleCommunaute taille;
    @OneToOne(cascade = CascadeType.ALL)
    private PersonnageEntity dirigeant;

    @OneToMany(cascade = CascadeType.ALL)
    private List<PersonnageEntity> individusNotables = new ArrayList<>();
    private String calamiteActuelle;
    private String traitsDistinctifs;
    private String estCelebrePour;
    private String lieuxInteret;
    @ManyToOne
    @JoinColumn(name = "aventure_id")
    private AventureEntity aventure;

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public TailleCommunaute getTaille() {
        return taille;
    }

    public void setTaille(TailleCommunaute taille) {
        this.taille = taille;
    }

    public PersonnageEntity getDirigeant() {
        return dirigeant;
    }

    public void setDirigeant(PersonnageEntity dirigeant) {
        this.dirigeant = dirigeant;
    }

    public List<PersonnageEntity> getIndividusNotables() {
        return individusNotables;
    }

    public void setIndividusNotables(List<PersonnageEntity> individusNotables) {
        this.individusNotables = individusNotables;
    }

    public String getCalamiteActuelle() {
        return calamiteActuelle;
    }

    public void setCalamiteActuelle(String calamiteActuelle) {
        this.calamiteActuelle = calamiteActuelle;
    }

    public String getTraitsDistinctifs() {
        return traitsDistinctifs;
    }

    public void setTraitsDistinctifs(String traitsDistinctifs) {
        this.traitsDistinctifs = traitsDistinctifs;
    }

    public String getEstCelebrePour() {
        return estCelebrePour;
    }

    public void setEstCelebrePour(String estCelebrePour) {
        this.estCelebrePour = estCelebrePour;
    }

    public String getLieuxInteret() {
        return lieuxInteret;
    }

    public void setLieuxInteret(String lieuxInteret) {
        this.lieuxInteret = lieuxInteret;
    }

    public AventureEntity getAventure() {
        return aventure;
    }

    public void setAventure(AventureEntity aventure) {
        this.aventure = aventure;
    }
}
