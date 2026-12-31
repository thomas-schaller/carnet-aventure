package aventure.solo.configuration;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class MigrationEnumPostgresTest {
    @Test
    void recognizesOnlyTheEnumConstraintAndPreservesOtherChecks() {
        assertTrue(MigrationTypesJournal.estEnumPostgres("CHECK (((type)::text = ANY ((ARRAY['NOTE'::character varying, 'ORACLE'::character varying])::text[])))"));
        assertTrue(MigrationTypesJournal.estEnumPostgres("CHECK (\"type\" = ANY (ARRAY['NOTE'::text, 'DESCRIPTION'::text]))"));
        assertFalse(MigrationTypesJournal.estEnumPostgres("CHECK ((type = 'NOTE') OR (numero_scene > 0))"));
        assertFalse(MigrationTypesJournal.estEnumPostgres("CHECK ((autre)::text = ANY ((ARRAY['NOTE'::character varying])::text[]))"));
    }
}
