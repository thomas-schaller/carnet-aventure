package aventure.solo.controller;

import aventure.solo.model.BlocPresentation;
import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.safety.Safelist;
import java.util.List;
import java.util.Objects;

final class NettoyageDocument {
    private NettoyageDocument() { }

    static List<BlocPresentation> nettoyer(List<BlocPresentation> blocs) {
        if (blocs == null || blocs.stream().anyMatch(Objects::isNull))
            throw new IllegalArgumentException("La liste des blocs est obligatoire.");
        return BlocPresentation.validerDocument(blocs).stream().map(NettoyageDocument::nettoyerBloc).toList();
    }

    private static BlocPresentation nettoyerBloc(BlocPresentation bloc) {
        if (bloc.type() != BlocPresentation.Type.TEXTE) return bloc;
        var document = Jsoup.parseBodyFragment(bloc.texte());
        if (!document.select("img, video, audio, iframe, object, embed, svg, picture, source").isEmpty())
            throw new IllegalArgumentException("Les illustrations doivent être ajoutées dans un bloc image.");
        var liste = Safelist.basic().addTags("u", "s", "h1", "h2", "h3", "span")
                .addAttributes("li", "data-list").addAttributes("span", "class").preserveRelativeLinks(true);
        String html = Jsoup.clean(bloc.texte(), "https://carnet.invalid/", liste, new Document.OutputSettings().prettyPrint(false));
        if (Jsoup.parseBodyFragment(html).text().isBlank())
            throw new IllegalArgumentException("Le bloc de texte doit contenir du texte.");
        return new BlocPresentation(bloc.id(), bloc.type(), html, null);
    }
}
