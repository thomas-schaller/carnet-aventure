package aventure.solo.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.NoSuchElementException;

@RestControllerAdvice(assignableTypes = {IdentiteNarrativeController.class, LieuController.class, EncyclopedieController.class, UniversController.class, GestionPersonnageController.class, GenerateurMotsController.class, InformationsPersonnageController.class, JournalController.class, AventureController.class, PersonnageController.class, FichePersonnageController.class, ImagePersonnageController.class, ObjectifController.class, PonderationController.class, CommunauteController.class, ImageCommunauteController.class})
public class ErreurModeleHandler {
    // Point d’entrée invoqué par Spring via réflexion.
    @SuppressWarnings("unused")
    @ExceptionHandler(aventure.solo.personnage.ErreurGestionPersonnage.class)
    public org.springframework.http.ResponseEntity<String> erreurDistante(aventure.solo.personnage.ErreurGestionPersonnage exception) {
        return org.springframework.http.ResponseEntity.status(exception.getStatut())
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON).body(exception.getCorps());
    }
    // Point d’entrée invoqué par Spring via réflexion.
    @SuppressWarnings("unused")
    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
    public String indisponible(IllegalStateException exception) { return exception.getMessage(); }

    // Point d’entrée invoqué par Spring via réflexion.
    @SuppressWarnings("unused")
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalide(IllegalArgumentException exception) { return exception.getMessage(); }

    // Point d’entrée invoqué par Spring via réflexion.
    @SuppressWarnings("unused")
    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String introuvable(NoSuchElementException exception) { return exception.getMessage(); }
}

