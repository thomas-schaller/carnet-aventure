package aventure.solo.moteur.oracle.persistence.entity;

import aventure.solo.value.SystemeJeu;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class SystemeJeuConverter implements AttributeConverter<SystemeJeu, String> {
    @Override public String convertToDatabaseColumn(SystemeJeu systeme) {
        return systeme == null ? null : systeme.id();
    }

    @Override public SystemeJeu convertToEntityAttribute(String id) {
        return id == null ? null : new SystemeJeu(id);
    }
}
