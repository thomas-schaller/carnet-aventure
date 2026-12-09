package aventure.solo.value;

import java.util.List;

/** Identifiants stables utilisés dans l'API et en base. */
public enum SystemeJeu {
    ANNEAU_UNIQUE_V2("L’Anneau Unique — 2e édition",
            List.of("CORPS", "COEUR", "ESPRIT"),
            List.of("PRESENCE", "ATHLETISME", "VIGILANCE", "EXPLORATION", "CHANT", "ARTISANAT",
                    "INSPIRATION", "VOYAGE", "INTUITION", "SOINS", "COURTOISIE", "ART_DE_LA_GUERRE",
                    "PERSUASION", "DISCRETION", "INSPECTION", "CHASSE", "ENIGMES", "CONNAISSANCES", "ARCS", "EPEES", "HACHES", "LANCES")),
    DND_5E_2024("Dungeons & Dragons — 5e édition (2024)",
            List.of("FORCE", "DEXTERITE", "CONSTITUTION", "INTELLIGENCE", "SAGESSE", "CHARISME"),
            List.of("ACROBATIES", "DRESSAGE", "ARCANES", "ATHLETISME", "TROMPERIE", "HISTOIRE",
                    "INTUITION", "INTIMIDATION", "INVESTIGATION", "MEDECINE", "NATURE", "PERCEPTION",
                    "REPRESENTATION", "PERSUASION", "RELIGION", "ESCAMOTAGE", "DISCRETION", "SURVIE"));

    private final String libelle;
    private final List<String> caracteristiques;
    private final List<String> competences;

    SystemeJeu(String libelle, List<String> caracteristiques, List<String> competences) {
        this.libelle = libelle;
        this.caracteristiques = caracteristiques;
        this.competences = competences;
    }

    public String getLibelle() { return libelle; }
    public List<String> getCaracteristiques() { return caracteristiques; }
    public List<String> getCompetences() { return competences; }
}
