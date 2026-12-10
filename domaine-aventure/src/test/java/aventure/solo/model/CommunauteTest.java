package aventure.solo.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import aventure.solo.value.TailleCommunaute;

class CommunauteTest {

    static String nomCommunaute = "Communaute";
    TailleCommunaute taille= TailleCommunaute.VILLAGE;
    Communaute communaute ;
    @BeforeEach
    public void initCommunaute(){
        communaute = new Communaute(nomCommunaute, taille);
    }

    @Test
    void testInitCommunaute() {
        assertEquals(nomCommunaute,communaute.getNom());
        assertEquals(taille,communaute.getTaille());
        assertNull(communaute.getDirigeant());
        assertNull(communaute.getCalamiteActuelle());
        assertNull(communaute.getEstCelebrePour());
        assertEquals(java.util.List.of(), communaute.getLieuxInteret());
        assertEquals(java.util.List.of(), communaute.getTraitsDistinctifs());
    }

@Test
    void testAjoutDirigeant()
{
    Personnage dirigeant = new Personnage("Isaac Newton", "grand et brun");
    communaute.setDirigeant(dirigeant);
    assertEquals(dirigeant,communaute.getDirigeant());
}

@Test
    void testCalamite()
{
    String calamite ="des bandits attaquent souvent la communauté.";
    communaute.setCalamiteActuelle(calamite);
    assertEquals(calamite,communaute.getCalamiteActuelle());
}

@Test
    void testLieuInteret()
{
    String lieuInteret = "un autel de la chance";
    communaute.setLieuxInteret(java.util.List.of(lieuInteret));
    assertEquals(java.util.List.of(lieuInteret),communaute.getLieuxInteret());
}

    @Test
    void testCelebre()
    {
        String celebre = "la meilleur bière de la région";
        communaute.setEstCelebrePour(celebre);
        assertEquals(celebre,communaute.getEstCelebrePour());
    }

    @Test
    void testTraitsDistinctifs()
    {
        String trait = "la ville a été construite à partir d'antiques murailles d'un matériau inconnu.";
        communaute.setTraitsDistinctifs(java.util.List.of(trait));
        assertEquals(java.util.List.of(trait),communaute.getTraitsDistinctifs());
    }
}