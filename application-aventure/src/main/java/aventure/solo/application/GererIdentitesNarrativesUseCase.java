package aventure.solo.application;

import aventure.solo.model.BlocPresentation;
import aventure.solo.model.IdentiteNarrative;
import aventure.solo.port.IdentiteNarrativeRepository;
import aventure.solo.port.UniversRepository;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

public class GererIdentitesNarrativesUseCase {
    private final UniversRepository univers;
    private final IdentiteNarrativeRepository personnages;

    public GererIdentitesNarrativesUseCase(UniversRepository univers, IdentiteNarrativeRepository personnages) {
        this.univers = univers;
        this.personnages = personnages;
    }

    private void verifierUnivers(UUID id) {
        univers.findById(id).orElseThrow(() -> new NoSuchElementException("Univers introuvable."));
    }

    public List<IdentiteNarrative.Resume> lister(UUID universId) {
        verifierUnivers(universId);
        return personnages.lister(universId);
    }

    public IdentiteNarrative consulter(UUID universId, UUID id) {
        verifierUnivers(universId);
        return personnages.trouver(universId, id)
                .orElseThrow(() -> new NoSuchElementException("Identité introuvable dans cet univers."));
    }

    public IdentiteNarrative creer(UUID universId, String nom, String portrait,
                                   List<BlocPresentation> description, List<BlocPresentation> biographie) {
        verifierUnivers(universId);
        return personnages.sauver(new IdentiteNarrative(UUID.randomUUID(), universId, nom, portrait, description, biographie));
    }

    public IdentiteNarrative modifier(UUID universId, UUID id, String nom, String portrait,
                                      List<BlocPresentation> description, List<BlocPresentation> biographie) {
        return personnages.sauver(consulter(universId, id).modifier(nom, portrait, description, biographie));
    }

    public void retirer(UUID universId, UUID id) {
        consulter(universId, id);
        personnages.retirer(universId, id);
    }
}
