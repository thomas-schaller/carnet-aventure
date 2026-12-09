package aventure.solo.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertSame;
import aventure.solo.value.SystemeJeu;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class PersonnageTest {

    private final String nomPersonnage = "Bital Velyn";
    private final String descriptionPersonnage ="un barde très connu à la côte des épées.";
    String historique1= "Il cherche un compagnon pour voyager jusqu'à la ville de Baldur.";
    Personnage personnage;
    /**
     * A la creation, un personnage a un nom, une description et un historique vide, il n'est pas un personnage joueur et son inventaire est vide.
     */
    @Test
    public void testInitPersonnage()
    {
        assertEquals(nomPersonnage, personnage.getNom());
        assertEquals(descriptionPersonnage, personnage.getDescription());
        assertEquals("", new Personnage(nomPersonnage, descriptionPersonnage).getHistorique());
        assertTrue(personnage.getInventaire().isEmpty());
        assertFalse(personnage.estJoueur());
    }

    /**
     * La description d'un personnage peut changer
     */

    @Test
    public void testModifierDescription(){
        String nouvelleDescription = personnage.getDescription()+"Il est jeune et beau.";
        personnage.setDescription(nouvelleDescription);
        assertEquals(nouvelleDescription, personnage.getDescription());
    }

    @Test
    public void testAjoutObjetInventaire(){
        String objet1 = "un luth";
        String objet2 = "une épée";
        personnage.ajouterObjetInventaire(objet1);
        personnage.ajouterObjetInventaire(objet2);
        assertEquals(2, personnage.getInventaire().size());
        assertTrue(personnage.getInventaire().contains(objet1));
        assertTrue(personnage.getInventaire().contains(objet2));
    }

    @Test
    public void testRetirerObjetInventaire(){
        String objet1 = "un luth";
        String objet2 = "une épée";
        personnage.ajouterObjetInventaire(objet1);
        personnage.ajouterObjetInventaire(objet2);
        personnage.retirerObjetInventaire(objet1);
        assertEquals(1, personnage.getInventaire().size());
        assertTrue(personnage.getInventaire().contains(objet2));
    }

    /** l'historique du personnage peut s'étoffer
     *
     */
    @Test
    public void testAjoutHistorique() {

        String historique2= "Son luth a été volé par Silas.";
        personnage.ajouterHistorique(historique2);
        assertEquals(historique1+"\n"+historique2, personnage.getHistorique());
    }

    @Test
    public void testEstJoueur() {
        assertThrows(IllegalArgumentException.class, () -> personnage.setEstJoueur(true));
        assertFalse(personnage.estJoueur());
        personnage.setFiche(new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of()));
        personnage.setEstJoueur(true);
        assertTrue(personnage.estJoueur());
        personnage.setEstJoueur(false);
        assertFalse(personnage.estJoueur());
    }
    
    @Test
    void cannotRemoveTheSheetOfAPlayerUntilTheyAreMarkedAsNonPlayer() {
        var fiche = new FichePersonnage(SystemeJeu.DND_5E_2024, 1, Map.of(), Map.of());
        personnage.setFiche(fiche);
        personnage.setEstJoueur(true);
        assertThrows(IllegalArgumentException.class, () -> personnage.setFiche(null));
        assertSame(fiche, personnage.getFiche());
        assertTrue(personnage.estJoueur());
        personnage.setEstJoueur(false);
        personnage.setFiche(null);
        assertFalse(personnage.estJoueur());
    }

    @BeforeEach
    public void initPersonnage(){
        personnage = new Personnage(nomPersonnage, descriptionPersonnage);
        personnage.ajouterHistorique(historique1);
    }
}
