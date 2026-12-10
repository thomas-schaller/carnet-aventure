package aventure.solo.moteur.oracle;

import aventure.solo.model.Groupe;
import aventure.solo.model.Communaute;
import aventure.solo.model.Intrigue;
import aventure.solo.model.Personnage;
import java.util.function.ToIntFunction;
import aventure.solo.moteur.oracle.model.evenement.*;
import aventure.solo.port.WordProvider;
import aventure.solo.value.StatutIntrigue;
import aventure.solo.moteur.oracle.model.value.FocusEvenement;
import aventure.solo.moteur.oracle.port.RandomEventGenerator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Random;

@Service
public class MythicRandomEventGenerator implements RandomEventGenerator {
    private final Random random;

    WordProvider wordGenerateur;
    @Autowired
    public MythicRandomEventGenerator(WordProvider wordGenerateurr) {
        this(wordGenerateurr, new Random());
    }

    MythicRandomEventGenerator(WordProvider wordGenerateur, Random random) {
        this.wordGenerateur = wordGenerateur;
        this.random = random;
    }

    @Override
    public RandomEvent generate(List<Intrigue> intrigues, List<Groupe> groupes) {

        FocusEvenement focus = genererFocus();
        SignificationEvenement signification = genererSignification(focus);
        CibleEvenement cible = genererCibleEvenement( focus, intrigues, groupes);


        return new RandomEvent(focus, signification,cible);
    }

    private CibleEvenement genererCibleEvenement(FocusEvenement focus, List<Intrigue> intrigues, List<Groupe> groupes) {
        return switch (focus) {
            case NPC_ACTION,
                 NPC_NEGATIVE,
                 NPC_POSITIVE,
                 REMOTE_EVENT -> {
                var groupe = aleatoireGroupe(groupes);
                yield groupe == null ? new CibleVide() : new CibleGroupe(groupe);
            }
            case MOVE_AWAY_FROM_THREAD,
                 MOVE_TOWARD_THREAD,
                 CLOSE_THREAD -> {
                var intrigue = aleatoireObjectif(intrigues);
                yield intrigue == null ? new CibleVide() : new CibleIntrigue(intrigue);
            }
            default -> new CibleVide();
        };
    }

    private SignificationEvenement genererSignification(FocusEvenement focus) {
        String word1,word2;
        if (focus.equals(FocusEvenement.INTRODUCE_NEW_NPC)) {
            word1 = wordGenerateur.genererMot("description1");
            word2 = wordGenerateur.genererMot("description2");
        }
        else {
            word1 = wordGenerateur.genererMot("action1");
            word2 = wordGenerateur.genererMot("action2");
        }
        return new SignificationEvenement(word1,word2);
    }

    private FocusEvenement genererFocus() {
        int roll = d100();

        if (roll <= 5) return FocusEvenement.REMOTE_EVENT;
        if (roll <= 10) return FocusEvenement.AMBIGUOUS_EVENT;
        if (roll <= 20) return FocusEvenement.INTRODUCE_NEW_NPC;
        if (roll <= 40) return FocusEvenement.NPC_ACTION;
        if (roll <= 45) return FocusEvenement.NPC_NEGATIVE;
        if (roll <= 50) return FocusEvenement.NPC_POSITIVE;
        if (roll <= 55) return FocusEvenement.MOVE_TOWARD_THREAD;
        if (roll <= 65) return FocusEvenement.MOVE_AWAY_FROM_THREAD;
        if (roll <= 70) return FocusEvenement.CLOSE_THREAD;
        if (roll <= 80) return FocusEvenement.PC_NEGATIVE;
        if (roll <= 85) return FocusEvenement.PC_POSITIVE;

        return FocusEvenement.CURRENT_CONTEXT;
    }

    private int d100() {
        return random.nextInt(100) + 1;
    }

    private Groupe aleatoireGroupe(List<Groupe> groupes) {
        var candidats = groupes.stream().filter(g -> !(g instanceof Personnage p) || !p.estJoueur()).toList();
        return tirerPondere(candidats, g -> g instanceof Personnage p ? p.getPonderation() : g instanceof Communaute c ? c.getPonderation() : 1);
    }

    private Intrigue aleatoireObjectif(List<Intrigue> intrigues) {
        var actives = intrigues.stream().filter(i -> i.getStatut() == StatutIntrigue.ACTIVE).toList();
        return tirerPondere(actives, Intrigue::getPonderation);
    }

    private <T> T tirerPondere(List<T> elements, ToIntFunction<T> poids) {
        int total = elements.stream().mapToInt(poids).sum();
        if (total == 0) return null;
        int tirage = random.nextInt(total);
        for (T element : elements) {
            tirage -= poids.applyAsInt(element);
            if (tirage < 0) return element;
        }
        throw new IllegalStateException("Tirage pondéré invalide.");
    }
}
