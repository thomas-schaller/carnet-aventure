package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.CategorieEncyclopedique;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "categorie_encyclopedique", indexes = @Index(columnList = "univers_id"))
public class CategorieEncyclopediqueEntity {
    @Id private UUID id;
    @Column(name = "univers_id", nullable = false) private UUID universId;
    @Column(nullable = false) private String nom;

    protected CategorieEncyclopediqueEntity() { }

    public CategorieEncyclopediqueEntity(CategorieEncyclopedique categorie) {
        id = categorie.id(); universId = categorie.universId(); nom = categorie.nom();
    }

    public CategorieEncyclopedique toDomain() { return new CategorieEncyclopedique(id, universId, nom); }
}
