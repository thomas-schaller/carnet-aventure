package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.IdentiteNarrative;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "identite_narrative", indexes = @Index(columnList = "univers_id"))
public class IdentiteNarrativeEntity {
    @Id private UUID id;
    @Column(name = "univers_id", nullable = false) private UUID universId;
    @Column(nullable = false) private String nom;
    @Lob private String portrait;

    @ElementCollection
    @CollectionTable(name = "identite_description", joinColumns = @JoinColumn(name = "identite_id"))
    @OrderColumn(name = "ordre")
    private List<BlocPresentationEmbeddable> description = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "identite_biographie", joinColumns = @JoinColumn(name = "identite_id"))
    @OrderColumn(name = "ordre")
    private List<BlocPresentationEmbeddable> biographie = new ArrayList<>();

    protected IdentiteNarrativeEntity() { }

    public IdentiteNarrativeEntity(IdentiteNarrative identite) {
        id = identite.id();
        universId = identite.universId();
        nom = identite.nom();
        portrait = identite.portrait();
        description = new ArrayList<>(identite.description().stream().map(BlocPresentationEmbeddable::new).toList());
        biographie = new ArrayList<>(identite.biographie().stream().map(BlocPresentationEmbeddable::new).toList());
    }

    public IdentiteNarrative toDomain() {
        return new IdentiteNarrative(id, universId, nom, portrait,
                description.stream().map(BlocPresentationEmbeddable::toDomain).toList(),
                biographie.stream().map(BlocPresentationEmbeddable::toDomain).toList());
    }
}
