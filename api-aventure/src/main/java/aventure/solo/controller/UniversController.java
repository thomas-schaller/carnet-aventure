package aventure.solo.controller;

import aventure.solo.application.GererUniversUseCase;
import aventure.solo.model.Univers;
import aventure.solo.model.BlocPresentation;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
public class UniversController {
    private final GererUniversUseCase useCase;

    public UniversController(GererUniversUseCase useCase) { this.useCase = useCase; }

    public record Saisie(String nom, String description) { }
    public record Archivage(boolean archive) { }
    public record Association(UUID universId) { }
    public record Presentation(List<BlocPresentation> blocs) { }
    public record Resume(UUID id, String nom, String description, boolean archive) {
        static Resume de(Univers u) { return new Resume(u.id(), u.nom(), u.description(), u.archive()); }
    }

    @GetMapping("/univers")
    public List<Resume> lister() { return useCase.lister().stream().map(Resume::de).toList(); }

    @GetMapping("/univers/{id}")
    public Univers consulter(@PathVariable("id") UUID id) { return useCase.trouver(id); }

    @PostMapping("/univers")
    @ResponseStatus(HttpStatus.CREATED)
    public Univers creer(@RequestBody Saisie saisie) { return useCase.creer(saisie.nom(), saisie.description()); }

    @PutMapping("/univers/{id}")
    public Univers modifier(@PathVariable("id") UUID id, @RequestBody Saisie saisie) {
        return useCase.modifier(id, saisie.nom(), saisie.description());
    }

    @PutMapping("/univers/{id}/presentation")
    public Univers modifierPresentation(@PathVariable("id") UUID id, @RequestBody Presentation presentation) {
        if (presentation.blocs() == null || presentation.blocs().stream().anyMatch(java.util.Objects::isNull))
            throw new IllegalArgumentException("La liste des blocs est obligatoire.");
        return useCase.modifierPresentation(id, presentation.blocs().stream().map(UniversController::nettoyer).toList());
    }

    private static BlocPresentation nettoyer(BlocPresentation bloc) {
        if (bloc.type() != BlocPresentation.Type.TEXTE) return bloc;
        var document = Jsoup.parseBodyFragment(bloc.texte());
        if (!document.select("img, video, audio, iframe, object, embed, svg, picture, source").isEmpty())
            throw new IllegalArgumentException("Les illustrations doivent être ajoutées dans un bloc image.");
        var liste = Safelist.basic().addTags("u", "s", "h1", "h2", "h3", "span")
                .addAttributes("li", "data-list").addAttributes("span", "class");
        String html = Jsoup.clean(bloc.texte(), "", liste, new Document.OutputSettings().prettyPrint(false));
        if (Jsoup.parseBodyFragment(html).text().isBlank())
            throw new IllegalArgumentException("Le bloc de texte doit contenir du texte.");
        return new BlocPresentation(bloc.id(), bloc.type(), html, null);
    }

    @PutMapping("/univers/{id}/archivage")
    public Univers archiver(@PathVariable("id") UUID id, @RequestBody Archivage archivage) {
        return useCase.archiver(id, archivage.archive());
    }

    @PutMapping("/aventure/{id}/univers")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void associer(@PathVariable("id") UUID id, @RequestBody Association association) {
        useCase.associer(id, association.universId());
    }
}
