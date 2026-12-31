package aventure.solo.application;

import aventure.solo.model.Univers;
import aventure.solo.port.AventureRepository;
import aventure.solo.port.UniversRepository;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

public class GererUniversUseCase {
    private final UniversRepository univers;
    private final AventureRepository aventures;

    public GererUniversUseCase(UniversRepository univers, AventureRepository aventures) {
        this.univers = univers;
        this.aventures = aventures;
    }

    public List<Univers> lister() { return univers.list(); }

    public Univers trouver(UUID id) {
        return univers.findById(id).orElseThrow(() -> new NoSuchElementException("Univers introuvable."));
    }

    public Univers creer(String nom, String description) {
        return univers.save(new Univers(UUID.randomUUID(), nom, description, false));
    }

    public Univers modifier(UUID id, String nom, String description) {
        return univers.save(trouver(id).modifier(nom, description));
    }

    public Univers modifierPresentation(UUID id, List<aventure.solo.model.BlocPresentation> blocs) {
        return univers.save(trouver(id).modifierPresentation(blocs));
    }

    public Univers archiver(UUID id, boolean archive) {
        return univers.save(trouver(id).archiver(archive));
    }

    public void validerNouvelleAssociation(UUID id) {
        if (id != null && trouver(id).archive()) {
            throw new IllegalArgumentException("Un univers archivé ne peut pas être associé à une nouvelle aventure.");
        }
    }

    public void associer(UUID aventureId, UUID universId) {
        var aventure = aventures.findById(aventureId)
                .orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        if (java.util.Objects.equals(aventure.getUniversId(), universId)) return;
        validerNouvelleAssociation(universId);
        aventure.setUniversId(universId);
        aventures.save(aventure);
    }
}
