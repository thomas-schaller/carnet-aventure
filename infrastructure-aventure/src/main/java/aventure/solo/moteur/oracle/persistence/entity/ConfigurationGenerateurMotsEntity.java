package aventure.solo.moteur.oracle.persistence.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "configuration_generateur_mots")
public class ConfigurationGenerateurMotsEntity {
    @Id
    private int id = 1;
    @Column(length = 2000, nullable = false)
    private String url;
    public ConfigurationGenerateurMotsEntity() { }
    public ConfigurationGenerateurMotsEntity(String url) { this.url = url; }
    public String getUrl() { return url; }
}
