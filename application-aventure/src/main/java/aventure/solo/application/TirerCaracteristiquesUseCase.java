package aventure.solo.application;

import aventure.solo.model.JetDes;
import aventure.solo.port.AventureRepository;
import aventure.solo.value.SystemeJeu;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;
import java.util.function.IntUnaryOperator;
import java.util.stream.IntStream;

/** Le carnet produit les dés ; le gestionnaire validera et enregistrera leur répartition. */
public class TirerCaracteristiquesUseCase {
    private final AventureRepository aventures;
    private final IntUnaryOperator de;
    public TirerCaracteristiquesUseCase(AventureRepository aventures) {
        this(aventures, faces -> java.util.concurrent.ThreadLocalRandom.current().nextInt(1, faces + 1));
    }
    public TirerCaracteristiquesUseCase(AventureRepository aventures, IntUnaryOperator de) {
        this.aventures = aventures; this.de = de;
    }
    public List<List<Integer>> execute(UUID aventureId, UUID personnageId) {
        var aventure = aventures.findById(aventureId).orElseThrow(() -> new NoSuchElementException("Aventure introuvable."));
        if (aventure.getPersonnages().stream().noneMatch(p -> personnageId.equals(p.getId())))
            throw new NoSuchElementException("Personnage introuvable dans cette aventure.");
        if (aventure.getSystemeJeu() != SystemeJeu.DND_5E_2024)
            throw new IllegalArgumentException("Le tirage des caractéristiques aux dés concerne D&D.");
        return IntStream.range(0, 6).mapToObj(i -> JetDes.lancer("4d6", de).resultats()).toList();
    }
}
