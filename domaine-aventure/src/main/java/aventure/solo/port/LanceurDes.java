package aventure.solo.port;

import java.util.List;

/** Port du moteur de dés génériques, indépendant des systèmes de jeu. */
public interface LanceurDes {
    List<Integer> lancer(int faces, int quantite, int modificateur);
}
