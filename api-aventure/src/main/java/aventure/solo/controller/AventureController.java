package aventure.solo.controller;

import aventure.solo.application.CreerAventureUseCase;
import aventure.solo.application.ListerAventureUseCase;
import aventure.solo.application.SupprimerAventureUseCase;
import aventure.solo.dto.AventureDTO;
import aventure.solo.mapper.AventureMapper;
import lombok.extern.java.Log;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/aventure")
@Log
public class AventureController {
    ListerAventureUseCase listerUseCase;
    CreerAventureUseCase creerUseCase;
    SupprimerAventureUseCase supprimerUseCase;
    private final AventureMapper mapper;
    @org.springframework.beans.factory.annotation.Autowired
    private aventure.solo.personnage.GestionPersonnageService gestionPersonnage;
    @org.springframework.beans.factory.annotation.Autowired
    private aventure.solo.port.ConsultationFiches fiches;

    public AventureController(ListerAventureUseCase listerUseCase, CreerAventureUseCase creerUseCase,SupprimerAventureUseCase supprimerUseCase, AventureMapper mapper) {
        this.listerUseCase = listerUseCase;
        this.creerUseCase = creerUseCase;
        this.supprimerUseCase = supprimerUseCase;
        this.mapper=mapper;
    }

    @PostMapping("/creer")
    public UUID creerAventure(@RequestBody AventureDTO aventure){
        var domaine = mapper.toDomain(aventure);
        gestionPersonnage.verifierSysteme(domaine.getSystemeJeu());
        return creerUseCase.execute(domaine);
    }

    @GetMapping("/all")
    public List<AventureDTO> listerAventure(){
        List<AventureDTO> result = new ArrayList<>();
        listerUseCase.execute().forEach(a -> {
            var erreurs = new java.util.HashMap<UUID, String>();
            for (var personnage : a.getPersonnages()) {
                if (personnage.getReferenceFiche() == null) continue;
                try { personnage.setFiche(fiches.consulter(personnage.getReferenceFiche())); }
                catch (RuntimeException ex) { erreurs.put(personnage.getId(), "Fiche externe indisponible. Réessayez depuis la fiche."); }
            }
            var dto = mapper.toDTO(a);
            dto.getPersonnages().forEach(p -> p.setErreurFiche(erreurs.get(p.getId())));
            result.add(dto);
        });
        return result;
    }

    @DeleteMapping("/{id}")
    public boolean supprimerAventure(@PathVariable("id") UUID aventureId){
        log.warning("suppression de l aventure "+aventureId);
        return  supprimerUseCase.execute(aventureId);
    }
}
