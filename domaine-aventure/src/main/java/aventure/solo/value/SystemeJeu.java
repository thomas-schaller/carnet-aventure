package aventure.solo.value;

/** Identifiant stable du gestionnaire de personnages, sans catalogue local. */
public record SystemeJeu(String id) {
    public static final SystemeJeu DND_2024 = new SystemeJeu("DND_2024");
    public static final SystemeJeu THE_ONE_RING_2E = new SystemeJeu("THE_ONE_RING_2E");

    public SystemeJeu {
        if (id == null || !id.matches("[A-Z][A-Z0-9_]{0,31}"))
            throw new IllegalArgumentException("Identifiant de système de jeu invalide.");
        id = switch (id) {
            case "DND_5E_2024" -> "DND_2024";
            case "ANNEAU_UNIQUE_V2" -> "THE_ONE_RING_2E";
            default -> id;
        };
    }
}
