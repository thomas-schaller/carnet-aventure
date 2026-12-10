package aventure.solo.model;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Cette classe représente un personnage dans l'aventure. Un personnage est un type de groupe qui possède un historique des événements auxquels il a participé.
 */
public class Personnage extends Groupe{



    private UUID id;
    private int ponderation = 1;

    public int getPonderation() { return ponderation; }
    public void setPonderation(int ponderation) {
        if (ponderation < 1 || ponderation > 3) {
            throw new IllegalArgumentException("La pondération doit être comprise entre 1 et 3.");
        }
        this.ponderation = ponderation;
    }

    private FichePersonnage fiche;
    private String image;
    private aventure.solo.value.CadrageImage imageCadrage = aventure.solo.value.CadrageImage.CENTRE;

    public aventure.solo.value.CadrageImage getImageCadrage() { return imageCadrage; }
    public void setImageCadrage(aventure.solo.value.CadrageImage cadrage) {
        this.imageCadrage = cadrage == null ? aventure.solo.value.CadrageImage.CENTRE : cadrage;
    }

    public String getImage() { return image; }
    public void setImage(String image) {
        if (image != null) {
            if (image.length() > 2_796_230 || !image.matches("data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+")) {
                throw new IllegalArgumentException("Choisissez une image PNG, JPEG ou WebP de 2 Mo maximum.");
            }
            byte[] contenu;
            try {
                contenu = java.util.Base64.getDecoder().decode(image.substring(image.indexOf(',') + 1));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Image invalide.");
            }
            if (contenu.length > 2 * 1024 * 1024) throw new IllegalArgumentException("L’image dépasse 2 Mo.");
            boolean png = image.startsWith("data:image/png;") && contenu.length >= 8
                    && java.util.Arrays.equals(java.util.Arrays.copyOf(contenu, 8), new byte[]{(byte)137,80,78,71,13,10,26,10});
            boolean jpeg = image.startsWith("data:image/jpeg;") && contenu.length >= 3
                    && contenu[0] == (byte)255 && contenu[1] == (byte)216 && contenu[2] == (byte)255;
            boolean webp = image.startsWith("data:image/webp;") && contenu.length >= 12
                    && new String(contenu, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")
                    && new String(contenu, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP");
            if (!png && !jpeg && !webp) throw new IllegalArgumentException("Le contenu de l’image est invalide.");
        }
        this.image = image;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public FichePersonnage getFiche() { return fiche; }
    public void setFiche(FichePersonnage fiche) {
        if (estJoueur && fiche == null) {
            throw new IllegalArgumentException("Passez le personnage en non-joueur avant de supprimer sa fiche.");
        }
        this.fiche = fiche;
    }

    private boolean estJoueur = false;
    //l'historique du personnage dans l'aventure
    private final List<String> historique = new ArrayList<>();

    /** L'inventaire du personnage */
    private final List<String> inventaire = new ArrayList<>();

    public Personnage(String name, String description) {
        super(name);
        setDescription(description);
    }

    public String getHistorique() {
        return String.join("\n", historique);
    }

    public List<String> getAllHistorique() {
        return historique;
    }
    public void ajouterHistorique(String event) {
        this.historique.add(event);
    }

    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        return super.equals(o);
    }

    @Override
    public int hashCode() {
        return super.hashCode();
    }

    public List<String> getInventaire() {
        return inventaire;
    }

    public void ajouterObjetInventaire(String objet) {
        this.inventaire.add(objet);
    }

    public void retirerObjetInventaire(String objet) {
        this.inventaire.remove(objet);
    }

    public boolean estJoueur() {
        return estJoueur;
    }

    public void setEstJoueur(boolean estJoueur) {
        if (estJoueur && fiche == null) {
            throw new IllegalArgumentException("Un personnage joueur doit posséder une fiche de personnage.");
        }
        this.estJoueur = estJoueur;
    }
}
