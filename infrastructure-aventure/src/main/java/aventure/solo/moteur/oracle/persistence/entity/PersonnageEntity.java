package aventure.solo.moteur.oracle.persistence.entity;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "personnage")
public class PersonnageEntity {

    @Id
    @GeneratedValue
    private UUID id;
    private Integer ponderation = 1;

    public int getPonderation() { return ponderation == null ? 1 : ponderation; }
    public void setPonderation(int ponderation) { this.ponderation = ponderation; }

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "fiche_id", unique = true)
    private FichePersonnageEntity fiche;
    private Boolean estJoueur = false;

    public FichePersonnageEntity getFiche() { return fiche; }
    public void setFiche(FichePersonnageEntity fiche) { this.fiche = fiche; }
    public boolean isEstJoueur() { return Boolean.TRUE.equals(estJoueur); }
    public void setEstJoueur(boolean estJoueur) { this.estJoueur = estJoueur; }

    private Double imageZoom;
    private Double imageX;
    private Double imageY;

    public Double getImageZoom() { return imageZoom; }
    public void setImageZoom(Double imageZoom) { this.imageZoom = imageZoom; }
    public Double getImageX() { return imageX; }
    public void setImageX(Double imageX) { this.imageX = imageX; }
    public Double getImageY() { return imageY; }
    public void setImageY(Double imageY) { this.imageY = imageY; }

    @Lob
    private String image;

    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }

    private String name;

    @Column(length = 2000)
    private String description;

    @ElementCollection
    @CollectionTable(name = "personnage_historique")
    @Column(length = 2000)
    private List<String> historique = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "personnage_inventaire")
    @OrderColumn(name = "position")
    @Column(length = 2000)
    private List<String> inventaire = new ArrayList<>();

    public List<String> getInventaire() {
        return inventaire;
    }

    public void setInventaire(List<String> inventaire) {
        this.inventaire = inventaire;
    }

    @ManyToOne
    @JoinColumn(name = "aventure_id")
    private AventureEntity aventure;

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public List<String> getHistorique() {
        return historique;
    }

    public void setHistorique(List<String> historique) {
        this.historique = historique;
    }

    public AventureEntity getAventure() {
        return aventure;
    }

    public void setAventure(AventureEntity aventure) {
        this.aventure = aventure;
    }
}