package aventure.solo.model;

import aventure.solo.value.MaitriseScene;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SceneMaitriseTest {
    @Test
    void evaluatesControlOnceAndClampsChaosAtBothLimits() {
        for (int initial : new int[]{1, 5, 9}) {
            for (var maitrise : MaitriseScene.values()) {
                var aventure = new Aventure("Voyage", initial);
                var scene = new Scene("Départ", "Résumé"); scene.setMaitrise(maitrise);
                aventure.creerScene(scene);
                int attendu = Math.max(1, Math.min(9, initial + (maitrise == MaitriseScene.MAITRISEE ? -1 : 1)));
                assertEquals(attendu, aventure.getChaosFactor());
                assertEquals(initial, scene.getChaosAvant()); assertEquals(attendu, scene.getChaosApres());
                assertEquals(1, scene.getNumeroScene());
            }
        }
        var aventure = new Aventure("Voyage", 5);
        assertThrows(IllegalArgumentException.class, () -> aventure.creerScene(new Scene("Sans bilan", "")));
        assertEquals(5, aventure.getChaosFactor()); assertTrue(aventure.getScenes().isEmpty());
    }
}
