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
        dto.setDescription("Roi");
        dto.setHistorique("Couronnement\nQuête");
        dto.setInventaire(List.of("Potion", "Épée", "Potion"));
        var restored = mapper.toDTO(mapper.toDomain(dto));
        assertEquals(dto, restored);
        assertEquals(dto.getInventaire(), mapper.toDomain(restored).getInventaire());
    }

    @Test
    void acceptsOlderRequestsWithoutInventoryAndExplicitNull() {
        PersonnageDTO dto = new PersonnageDTO();
        dto.setName("Arthur");
        assertTrue(mapper.toDomain(dto).getInventaire().isEmpty());
        dto.setInventaire(null);
        assertTrue(mapper.toDomain(dto).getInventaire().isEmpty());
        assertNull(mapper.toDomain(null));
    }
}
