package aventure.solo.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.NoSuchElementException;

@RestControllerAdvice(assignableTypes = {GenerateurMotsController.class, InformationsPersonnageController.class, JournalController.class, AventureController.class, PersonnageController.class, FichePersonnageController.class, ImagePersonnageController.class, ObjectifController.class, PonderationController.class, CommunauteController.class, ImageCommunauteController.class})
public class ErreurModeleHandler {
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalide(IllegalArgumentException exception) { return exception.getMessage(); }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public String introuvable(NoSuchElementException exception) { return exception.getMessage(); }
}
