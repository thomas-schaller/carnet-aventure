package aventure.solo.model;

import java.util.Objects;

public class Groupe {
    private static final int TAILLE_MAX_IMAGE = 5 * 1024 * 1024;
    private static final int TAILLE_MAX_IMAGE_ENCODEE = 4 * ((TAILLE_MAX_IMAGE + 2) / 3) + 23;
    @Override
    public boolean equals(Object o) {
        if (o == null || getClass() != o.getClass()) return false;
        Groupe groupe = (Groupe) o;
        return Objects.equals(getNom(), groupe.getNom());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(getNom());
    }

    private String nom;

    protected void renommer(String nom) { this.nom = nom; }

    private  String description;

    private String image;
    private aventure.solo.value.CadrageImage imageCadrage = aventure.solo.value.CadrageImage.CENTRE;

    public aventure.solo.value.CadrageImage getImageCadrage() { return imageCadrage; }
    public void setImageCadrage(aventure.solo.value.CadrageImage cadrage) {
        this.imageCadrage = cadrage == null ? aventure.solo.value.CadrageImage.CENTRE : cadrage;
    }

    public String getImage() { return image; }
    public void setImage(String image) {
        validerImage(image);
        this.image = image;
    }

    public static void validerImage(String image) {
        if (image != null) {
            if (image.length() > TAILLE_MAX_IMAGE_ENCODEE || !image.matches("data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+")) {
                throw new IllegalArgumentException("Choisissez une image PNG, JPEG ou WebP de 5 Mo maximum.");
            }
            byte[] contenu;
            try {
                contenu = java.util.Base64.getDecoder().decode(image.substring(image.indexOf(',') + 1));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Image invalide.");
            }
            if (contenu.length > TAILLE_MAX_IMAGE) throw new IllegalArgumentException("L’image dépasse 5 Mo.");
            boolean png = image.startsWith("data:image/png;") && contenu.length >= 8
                    && java.util.Arrays.equals(java.util.Arrays.copyOf(contenu, 8), new byte[]{(byte)137,80,78,71,13,10,26,10});
            boolean jpeg = image.startsWith("data:image/jpeg;") && contenu.length >= 3
                    && contenu[0] == (byte)255 && contenu[1] == (byte)216 && contenu[2] == (byte)255;
            boolean webp = image.startsWith("data:image/webp;") && contenu.length >= 12
                    && new String(contenu, 0, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("RIFF")
                    && new String(contenu, 8, 4, java.nio.charset.StandardCharsets.US_ASCII).equals("WEBP");
            if (!png && !jpeg && !webp) throw new IllegalArgumentException("Le contenu de l’image est invalide.");
        }
    }

    public Groupe(String nom) {
        this.nom = nom;
    }
    public String getNom() {
        return nom;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
       this.description = description;
    }


}
