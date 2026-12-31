package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.PassageNarratif;
import jakarta.persistence.*;
import java.util.UUID;

@Embeddable
public class PassageNarratifEmbeddable {
    private Boolean passageTexteRiche;
    private Boolean passageTexteLibre;
    private UUID passageId;
    @Enumerated(EnumType.STRING)
    private PassageNarratif.Type passageType;
    @Column(length = 1000000)
    private String passageTexte;
    private UUID passagePersonnageId;
    private String passageNom;
    @Lob
    private String passageImage;

    public PassageNarratifEmbeddable() { }
    public PassageNarratifEmbeddable(PassageNarratif passage) {
        passageTexteRiche = passage.texteRiche();
        passageTexteLibre = passage.texteLibre();
        passageId = passage.id(); passageType = passage.type(); passageTexte = passage.texte();
        passagePersonnageId = passage.personnageId(); passageNom = passage.nom(); passageImage = passage.image();
    }
    public PassageNarratif toDomain() {
        return new PassageNarratif(passageId, passageType, passageTexte, passagePersonnageId, passageNom, passageImage, Boolean.TRUE.equals(passageTexteLibre), Boolean.TRUE.equals(passageTexteRiche));
    }
}
