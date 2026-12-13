package aventure.solo.moteur.oracle.persistence.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "configuration_gestion_personnage")
public class ConfigurationGestionPersonnageEntity {
    // Identifiant lu et écrit par Hibernate via l’accès aux champs.
    @SuppressWarnings("unused")
    @Id
    private final int id = 1;
    @Column(length = 2000, nullable = false)
    private String url;
    // Constructeur sans argument requis par JPA.
    @SuppressWarnings("unused")
    protected ConfigurationGestionPersonnageEntity() { }
    public ConfigurationGestionPersonnageEntity(String url) { this.url = url; }
    public String getUrl() { return url; }
}
