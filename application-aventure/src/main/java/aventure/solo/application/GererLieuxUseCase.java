package aventure.solo.application;

import aventure.solo.model.BlocPresentation;
import aventure.solo.model.Lieu;
import aventure.solo.port.LieuRepository;
import aventure.solo.port.UniversRepository;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

public class GererLieuxUseCase {
    private final UniversRepository univers;
    private final LieuRepository lieux;

    public GererLieuxUseCase(UniversRepository univers, LieuRepository lieux) {
        this.univers = univers;
        this.lieux = lieux;
    }

    private void verifierUnivers(UUID id) {
        univers.findById(id).orElseThrow(() -> new NoSuchElementException("Univers introuvable."));
    }

    public List<Lieu.Resume> lister(UUID universId) {
        verifierUnivers(universId);
        return lieux.lister(universId);
    }

    public Lieu consulter(UUID universId, UUID id) {
        verifierUnivers(universId);
        return lieux.trouver(universId, id).orElseThrow(() -> new NoSuchElementException("Lieu introuvable dans cet univers."));
    }

    private Lieu enregistrer(Lieu lieu) {
        if (lieu.parentId() != null) {
            var parents = new HashMap<UUID, UUID>();
            for (var resume : lieux.lister(lieu.universId())) parents.put(resume.id(), resume.parentId());
            var visites = new HashSet<UUID>();
            visites.add(lieu.id());
            var courant = lieu.parentId();
            while (courant != null) {
                if (!visites.add(courant))
                    throw new IllegalArgumentException("La hiérarchie des lieux ne peut pas contenir de cycle.");
                if (!parents.containsKey(courant))
                    throw new IllegalArgumentException("Le parent doit appartenir au même univers.");
                courant = parents.get(courant);
            }
        }
        return lieux.sauver(lieu);
    }

    public Lieu creer(UUID universId, UUID parentId, String nom, String type, List<BlocPresentation> blocs) {
        verifierUnivers(universId);
        return enregistrer(new Lieu(UUID.randomUUID(), universId, parentId, nom, type, blocs));
    }

    public Lieu modifier(UUID universId, UUID id, UUID parentId, String nom, String type, List<BlocPresentation> blocs) {
        return enregistrer(consulter(universId, id).modifier(parentId, nom, type, blocs));
    }

    public void retirer(UUID universId, UUID id) {
        consulter(universId, id);
        if (lieux.lister(universId).stream().anyMatch(l -> id.equals(l.parentId())))
            throw new IllegalArgumentException("Un lieu contenant des sous-lieux ne peut pas être retiré.");
        lieux.retirer(universId, id);
    }
}
