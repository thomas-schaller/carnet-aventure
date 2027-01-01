package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.Lieu;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "lieu", indexes = {
        @Index(columnList = "univers_id"),
        @Index(columnList = "parent_id")
})
public class LieuEntity {
    @Id private UUID id;
    @Column(name = "univers_id", nullable = false) private UUID universId;
    @Column(name = "parent_id") private UUID parentId;
    @Column(nullable = false) private String nom;
    private String type;

    @ElementCollection
    @CollectionTable(name = "lieu_bloc", joinColumns = @JoinColumn(name = "lieu_id"))
    @OrderColumn(name = "ordre")
    private List<BlocPresentationEmbeddable> blocs = new ArrayList<>();

    protected LieuEntity() { }

    public LieuEntity(Lieu lieu) {
        id = lieu.id();
        universId = lieu.universId();
        parentId = lieu.parentId();
        nom = lieu.nom();
        type = lieu.type();
        blocs = new ArrayList<>(lieu.blocs().stream().map(BlocPresentationEmbeddable::new).toList());
    }

    public Lieu toDomain() {
        return new Lieu(id, universId, parentId, nom, type, blocs.stream().map(BlocPresentationEmbeddable::toDomain).toList());
    }
}
