package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.model.BlocPresentation;
import jakarta.persistence.*;
import java.util.UUID;

@Embeddable
public class BlocPresentationEmbeddable {
    private UUID blocId;
    @Enumerated(EnumType.STRING)
    private BlocPresentation.Type blocType;
    @Column(length = 1000000)
    private String blocTexte;
    @Lob
    private String blocImage;

    protected BlocPresentationEmbeddable() { }

    public BlocPresentationEmbeddable(BlocPresentation bloc) {
        blocId = bloc.id();
        blocType = bloc.type();
        blocTexte = bloc.texte();
        blocImage = bloc.image();
    }

    public BlocPresentation toDomain() { return new BlocPresentation(blocId, blocType, blocTexte, blocImage); }
}
