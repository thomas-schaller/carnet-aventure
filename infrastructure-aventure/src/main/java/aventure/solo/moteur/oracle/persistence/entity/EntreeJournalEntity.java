package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.EntreeJournal;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "journal_entree")
public class EntreeJournalEntity {
    @Id
    private UUID id;
    private Instant date;
    private int numeroScene;
    @Enumerated(EnumType.STRING)
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.VARCHAR)
    private EntreeJournal.Type type;
    @Column(length = 20000)
    private String contenu;
    @Embedded
    private PassageNarratifEmbeddable passage;
    @ElementCollection
    @CollectionTable(name = "journal_donnees", joinColumns = @JoinColumn(name = "entree_id"))
    @MapKeyColumn(name = "cle")
    @Column(name = "valeur", length = 20000)
    private final Map<String, String> donnees = new HashMap<>();

    public EntreeJournalEntity() { }
    public EntreeJournalEntity(EntreeJournal entree) {
        id = entree.id(); date = entree.date(); numeroScene = entree.numeroScene();
        type = entree.type(); contenu = entree.contenu(); donnees.putAll(entree.donnees());
        passage = entree.passage() == null ? null : new PassageNarratifEmbeddable(entree.passage());
    }
    public EntreeJournal toDomain() { return new EntreeJournal(id, date, numeroScene, type, contenu, donnees, passage == null ? null : passage.toDomain()); }
}
