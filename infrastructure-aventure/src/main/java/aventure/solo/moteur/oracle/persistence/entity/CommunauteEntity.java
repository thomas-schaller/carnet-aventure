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
    private final List<PersonnageEntity> individusNotables = new ArrayList<>();
    @ManyToOne(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinColumn(name = "responsable_id")
    private PersonnageEntity dirigeantLie;

    @ManyToMany(cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @JoinTable(name = "communaute_notables", joinColumns = @JoinColumn(name = "communaute_id"),
            inverseJoinColumns = @JoinColumn(name = "personnage_id"))
    @OrderColumn(name = "position")
    private final List<PersonnageEntity> notablesLies = new ArrayList<>();

    @Column(length = 2000)
    private String calamiteActuelle;
    // Anciennes colonnes conservées pour relire les communautés déjà enregistrées.
    private String traitsDistinctifs;
    @Column(length = 2000)
    private String estCelebrePour;
    private String lieuxInteret;

    @ElementCollection
    @CollectionTable(name = "communaute_traits", joinColumns = @JoinColumn(name = "communaute_id"))
    @OrderColumn(name = "position")
    @Column(name = "valeur", length = 2000)
    private final List<String> listeTraitsDistinctifs = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "communaute_lieux", joinColumns = @JoinColumn(name = "communaute_id"))
    @OrderColumn(name = "position")
    @Column(name = "valeur", length = 2000)
    private final List<String> listeLieuxInteret = new ArrayList<>();

    @Column(precision = 19, scale = 2)
    private java.math.BigDecimal valeurObjetLePlusCher;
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
        return dirigeantLie != null ? dirigeantLie : dirigeant;
    }

    public void setDirigeant(PersonnageEntity dirigeant) {
        this.dirigeant = null;
        this.dirigeantLie = dirigeant;
    }

    public List<PersonnageEntity> getIndividusNotables() {
        return notablesLies.isEmpty() ? individusNotables : notablesLies;
    }

    public void setIndividusNotables(List<PersonnageEntity> individusNotables) {
        this.individusNotables.clear();
        this.notablesLies.clear();
        if (individusNotables != null) this.notablesLies.addAll(individusNotables);
    }

    public String getCalamiteActuelle() {
        return calamiteActuelle;
    }

    public void setCalamiteActuelle(String calamiteActuelle) {
        this.calamiteActuelle = calamiteActuelle;
    }

    public List<String> getTraitsDistinctifs() {
        return listeTraitsDistinctifs.isEmpty() && traitsDistinctifs != null && !traitsDistinctifs.isBlank()
                ? List.of(traitsDistinctifs) : listeTraitsDistinctifs;
    }

    public void setTraitsDistinctifs(List<String> valeurs) {
        this.traitsDistinctifs = null;
        listeTraitsDistinctifs.clear();
        if (valeurs != null) listeTraitsDistinctifs.addAll(valeurs);
    }

    public String getEstCelebrePour() {
        return estCelebrePour;
    }

    public void setEstCelebrePour(String estCelebrePour) {
        this.estCelebrePour = estCelebrePour;
    }

    public List<String> getLieuxInteret() {
        return listeLieuxInteret.isEmpty() && lieuxInteret != null && !lieuxInteret.isBlank()
                ? List.of(lieuxInteret) : listeLieuxInteret;
    }

    public void setLieuxInteret(List<String> valeurs) {
        this.lieuxInteret = null;
        listeLieuxInteret.clear();
        if (valeurs != null) listeLieuxInteret.addAll(valeurs);
    }

    public java.math.BigDecimal getValeurObjetLePlusCher() { return valeurObjetLePlusCher; }
    public void setValeurObjetLePlusCher(java.math.BigDecimal valeur) { valeurObjetLePlusCher = valeur; }

    public AventureEntity getAventure() {
        return aventure;
    }

    public void setAventure(AventureEntity aventure) {
        this.aventure = aventure;
    }
}
