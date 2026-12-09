package aventure.solo.value;

/** Position en pourcentage dans la zone disponible et zoom relatif au portrait rempli. */
public record CadrageImage(double zoom, double x, double y) {
    public static final CadrageImage CENTRE = new CadrageImage(1, 50, 50);

    public CadrageImage {
        if (!Double.isFinite(zoom) || !Double.isFinite(x) || !Double.isFinite(y)
                || zoom < 1 || zoom > 4 || x < 0 || x > 100 || y < 0 || y > 100) {
            throw new IllegalArgumentException("Le cadrage de l’image est invalide.");
        }
    }
}
