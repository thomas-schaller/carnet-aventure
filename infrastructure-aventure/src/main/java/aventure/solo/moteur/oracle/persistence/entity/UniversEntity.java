package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.Univers;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "univers")
public class UniversEntity {
    @Id
    private UUID id;
    @Column(nullable = false)
    private String nom;
    @Column(length = 10000, nullable = false)
    private String description;
    @Column(nullable = false)
    private boolean archive;

    protected UniversEntity() { }

    public UniversEntity(Univers univers) {
        id = univers.id();
        nom = univers.nom();
        description = univers.description();
        archive = univers.archive();
    }

    public Univers toDomain() { return new Univers(id, nom, description, archive); }
}
