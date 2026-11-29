package aventure.solo.model;

import java.util.UUID;
import java.util.Base64;

public class Scene {

    private UUID id;

    public UUID getId() { return id; }

    public void setId(UUID id) { this.id = id; }

    private final String titre;
    private final String description;
    private int numeroScene = 1;
    private String image;

    public String getImage() {
        return image;
    }

    public void setImage(String image) {
        if (image != null) {
            int separator = image.indexOf(',');
            if (separator < 0 || !image.substring(0, separator).matches("data:image/(png|jpeg|webp|gif);base64")
                    || image.length() > ((5 * 1024 * 1024 + 2) / 3) * 4 + 23) {
                throw new IllegalArgumentException("Image invalide : PNG, JPEG, WebP ou GIF de 5 Mo maximum attendu");
            }
            byte[] data = Base64.getDecoder().decode(image.substring(separator + 1));
            if (data.length == 0 || data.length > 5 * 1024 * 1024) {
                throw new IllegalArgumentException("L’image doit contenir entre 1 octet et 5 Mo");
            }
        }
        this.image = image;
    }


    public Scene(String titre, String description )
    {
        this.titre=titre;
        this.description=description;
    }

    public String getTitre() {
        return titre;
    }

    public String getDescription() {
        return description;
    }

    public int getNumeroScene() {
    return numeroScene;
    }

    public void setNumeroScene(int numeroScene) {
        this.numeroScene=numeroScene;
    }

}
