package aventure.solo.moteur.oracle;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertEquals;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;

import aventure.solo.model.Groupe;
import aventure.solo.model.Intrigue;
import aventure.solo.model.Personnage;
import aventure.solo.moteur.oracle.model.evenement.RandomEvent;
import aventure.solo.port.WordProvider;

@ExtendWith(MockitoExtension.class)
class MythicRandomEventGeneratorTest {
    @Mock
    WordProvider wordProvider;
    @Mock
    Random random;
    @InjectMocks
    MythicRandomEventGenerator randomGenerator;

    @Test
    public void testGenerate(){

        when(random.nextInt(100)).thenReturn(20);
        when(random.nextInt(1)).thenReturn(0);
        when(wordProvider.genererMot("action1")).thenReturn("traquer");
        when(wordProvider.genererMot("action2")).thenReturn("detruire");
        Intrigue intrigue = new Intrigue("trouver une mission");
        List<Intrigue> intrigues = new ArrayList<>();
        intrigues.add(intrigue);
        Personnage p = new Personnage("Gandalf", "un magicien tout de gris vêtu");
        List<Groupe> lp = new ArrayList<>();
        lp.add(p);
        RandomEvent re =randomGenerator.generate(intrigues,lp);
        assertEquals("traquer", re.meaning().mot1());
        assertEquals("detruire", re.meaning().mot2());
        System.out.println(re);
    }

}