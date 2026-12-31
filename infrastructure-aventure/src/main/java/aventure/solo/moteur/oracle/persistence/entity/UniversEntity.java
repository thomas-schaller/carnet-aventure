package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.Univers;
import jakarta.persistence.*;
import java.util.UUID;
import java.util.ArrayList;
import java.util.List;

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

    @ElementCollection
    @CollectionTable(name = "univers_presentation", joinColumns = @JoinColumn(name = "univers_id"))
    @OrderColumn(name = "ordre")
    private List<BlocPresentationEmbeddable> presentation = new ArrayList<>();

    protected UniversEntity() { }

    public UniversEntity(Univers univers) {
        id = univers.id();
        nom = univers.nom();
        description = univers.description();
        archive = univers.archive();
        presentation = new ArrayList<>(univers.presentation().stream().map(BlocPresentationEmbeddable::new).toList());
    }

    public Univers toDomain() { return new Univers(id, nom, description, archive, presentation.stream().map(BlocPresentationEmbeddable::toDomain).toList()); }
}
