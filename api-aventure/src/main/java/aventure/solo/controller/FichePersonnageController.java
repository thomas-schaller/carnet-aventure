package aventure.solo.controller;

import aventure.solo.application.GererFichesPersonnageUseCase;
import aventure.solo.dto.FichePersonnageDTO;
import aventure.solo.mapper.PersonnageMapper;
import aventure.solo.value.SystemeJeu;
import org.springframework.web.bind.annotation.*;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import aventure.solo.model.creation.CatalogueCreation;

@RestController
@RequestMapping("/aventure")
public class FichePersonnageController {
    private final GererFichesPersonnageUseCase useCase;
    private final PersonnageMapper mapper;

    public FichePersonnageController(GererFichesPersonnageUseCase useCase, PersonnageMapper mapper) {
        this.useCase = useCase;
        this.mapper = mapper;
    }

    public record DefinitionSysteme(SystemeJeu id, String libelle, List<String> caracteristiques, List<String> competences,
            List<CatalogueCreation.Classe> classes, List<CatalogueCreation.Origine> origines,
            List<String> especes, List<String> langues, List<CatalogueCreation.Culture> cultures,
            List<CatalogueCreation.Vocation> vocations, List<String> donsOrigine,
            java.util.Map<String, List<String>> lignages, List<String> vertus, List<String> recompenses,
            java.util.Map<String, List<String>> competencesEspeces) { }
    public record ChoixSysteme(SystemeJeu systemeJeu) { }

    @GetMapping("/systemes-jeu")
    public List<DefinitionSysteme> systemesJeu() {
        return Arrays.stream(SystemeJeu.values()).map(s -> new DefinitionSysteme(
                s, s.getLibelle(), s.getCaracteristiques(), s.getCompetences(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.CLASSES : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.ORIGINES : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.ESPECES : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.LANGUES : List.of(),
                s == SystemeJeu.ANNEAU_UNIQUE_V2 ? CatalogueCreation.CULTURES : List.of(),
                s == SystemeJeu.ANNEAU_UNIQUE_V2 ? CatalogueCreation.VOCATIONS : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.DONS_ORIGINE : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.LIGNAGES : java.util.Map.of(),
                s == SystemeJeu.ANNEAU_UNIQUE_V2 ? CatalogueCreation.VERTUS : List.of(),
                s == SystemeJeu.ANNEAU_UNIQUE_V2 ? CatalogueCreation.RECOMPENSES : List.of(),
                s == SystemeJeu.DND_5E_2024 ? CatalogueCreation.COMPETENCES_ESPECES : java.util.Map.of())).toList();
    }

    @PostMapping("/fiches/apercu")
    public FichePersonnageDTO apercu(@RequestBody FichePersonnageDTO fiche) {
        fiche.setCreationValidee(false);
        var domaine = mapper.toDomain(fiche);
        var resultat = aventure.solo.model.creation.ReglesCreation.calculer(domaine.getSystemeJeu(), domaine.getCreation());
        var dto = mapper.toDTO(domaine);
        dto.setCaracteristiques(resultat.caracteristiques());
        dto.setCompetences(resultat.competences());
        return dto;
    }

    @PutMapping("/{id}/systeme-jeu")
    public void modifierSysteme(@PathVariable("id") UUID id, @RequestBody ChoixSysteme choix) {
        useCase.modifierSysteme(id, choix.systemeJeu());
    }

    @PutMapping("/{id}/personnage/{personnageId}/fiche")
    public void modifierFiche(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId,
                              @RequestBody FichePersonnageDTO fiche) {
        if (fiche == null) throw new IllegalArgumentException("La fiche est obligatoire.");
        useCase.modifierFiche(id, personnageId, mapper.toDomain(fiche));
    }

    public record ValeursFiche(int niveau, java.util.Map<String, Integer> caracteristiques, java.util.Map<String, Integer> competences) { }
    @PutMapping("/{id}/personnage/{personnageId}/fiche/valeurs")
    public void actualiser(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId, @RequestBody ValeursFiche valeurs) {
        useCase.actualiserFiche(id, personnageId, valeurs.niveau(), valeurs.caracteristiques(), valeurs.competences());
    }

    @DeleteMapping("/{id}/personnage/{personnageId}/fiche")
    public void supprimerFiche(@PathVariable("id") UUID id, @PathVariable("personnageId") UUID personnageId) {
        useCase.modifierFiche(id, personnageId, null);
    }
}
