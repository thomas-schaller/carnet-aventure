package aventure.solo.controller;

import aventure.solo.application.AjoutSceneUseCase;
import aventure.solo.application.ModifierSceneUseCase;
import java.util.NoSuchElementException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import aventure.solo.dto.SceneDTO;
import aventure.solo.mapper.SceneMapper;
import lombok.extern.java.Log;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/aventure")
@Log
public class SceneController {

    AjoutSceneUseCase useCase;
    SceneMapper mapper;
    private final ModifierSceneUseCase modifierSceneUseCase;
    public SceneController(AjoutSceneUseCase useCase, SceneMapper mapper, ModifierSceneUseCase modifierSceneUseCase)
    {
        this.modifierSceneUseCase = modifierSceneUseCase;
        this.useCase = useCase;
        this.mapper = mapper;
    }

    @PostMapping("/{id}/scene")
    public void ajouterScene(@PathVariable("id") UUID id, @RequestBody SceneDTO scene)
    {
        log.info("Ajout d’une scène à l’aventure " + id);
        useCase.execute(id,mapper.toDomain(scene));
    }

    @PutMapping("/{id}/scene/{sceneId}")
    public void modifierScene(@PathVariable("id") UUID id,
                              @PathVariable("sceneId") UUID sceneId,
                              @RequestBody SceneDTO scene) {
        try {
            modifierSceneUseCase.execute(id, sceneId, mapper.toDomain(scene));
        } catch (NoSuchElementException exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, exception.getMessage());
        }
    }
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public String invalidScene(IllegalArgumentException exception) {
        return exception.getMessage();
    }
}
