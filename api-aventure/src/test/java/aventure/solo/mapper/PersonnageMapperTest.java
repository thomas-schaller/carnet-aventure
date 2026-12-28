package aventure.solo.mapper;

import aventure.solo.dto.PersonnageDTO;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class PersonnageMapperTest {
    private final PersonnageMapper mapper = new PersonnageMapperImpl();

    @Test
    void preservesInventoryOrderDuplicatesAndHistoryAcrossRoundTrip() {
        PersonnageDTO dto = new PersonnageDTO();
        dto.setName("Arthur");
        dto.setPonderation(3);
        dto.setImage("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
        dto.setDescription("Roi");
        dto.setImageCadrage(new aventure.solo.value.CadrageImage(2, 20, 80));
        dto.setHistorique("Couronnement\nQuête");
        dto.setInventaire(List.of("Potion", "Épée", "Potion"));
        var fiche = new aventure.solo.dto.FichePersonnageDTO();
        fiche.setSystemeJeu(aventure.solo.value.SystemeJeu.DND_5E_2024);
        fiche.setNiveau(3);
        fiche.setCaracteristiques(java.util.Map.of("FORCE", 16));
        fiche.setCompetences(java.util.Map.of("ATHLETISME", 5));
        dto.setFiche(fiche);
        dto.setId(java.util.UUID.randomUUID());
        dto.setEstJoueur(true);
        var restored = mapper.toDTO(mapper.toDomain(dto));
        assertEquals(dto.getId(), restored.getId());
        assertEquals(3, restored.getPonderation());
        assertEquals(dto.getImage(), restored.getImage());
        assertEquals(dto.getImageCadrage(), restored.getImageCadrage());
        assertEquals(dto.getName(), restored.getName());
        assertEquals(dto.getDescription(), restored.getDescription());
        assertEquals(dto.getHistorique(), restored.getHistorique());
        assertEquals(dto.getInventaire(), restored.getInventaire());
        assertEquals(dto.isEstJoueur(), restored.isEstJoueur());
        assertEquals(dto.getFiche().getCaracteristiques(), restored.getFiche().getCaracteristiques());
        assertEquals(dto.getFiche().getCompetences(), restored.getFiche().getCompetences());
        assertTrue(restored.getFiche().getErreursCreation().isEmpty(), "Aucune validation locale des règles");
        assertEquals(dto.getInventaire(), mapper.toDomain(restored).getInventaire());
    }

    @Test
    void acceptsOlderRequestsWithoutInventoryAndExplicitNull() {
        PersonnageDTO dto = new PersonnageDTO();
        dto.setName("Arthur");
        assertTrue(mapper.toDomain(dto).getInventaire().isEmpty());
        dto.setInventaire(null);
        assertTrue(mapper.toDomain(dto).getInventaire().isEmpty());
        assertNull(mapper.toDomain((PersonnageDTO) null));
    }
}

