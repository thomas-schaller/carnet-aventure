import { PassageNarratif } from '../common/passage-narratif.model';
import { BlocPresentation } from '../common/univers.model';

export function versPassages(blocs: BlocPresentation[]): PassageNarratif[] {
  return blocs.map(b => ({
    id: b.id, type: 'DESCRIPTION', texte: b.texte, image: b.image,
    texteLibre: b.type === 'TEXTE', texteRiche: b.type === 'TEXTE',
  }));
}

export function versBlocs(passages: PassageNarratif[]): BlocPresentation[] {
  return passages.map(p => ({ id: p.id, type: p.texteLibre ? 'TEXTE' : 'IMAGE', texte: p.texte, image: p.image ?? null }));
}

export function erreurDocument(blocs: BlocPresentation[]): string {
    if (blocs.length > 100 || blocs.reduce((n, b) => n + b.texte.length + (b.image?.length ?? 0), 0) > 10_000_000) {
      return 'La présentation est trop volumineuse (100 blocs et 10 millions de caractères maximum).';
    }
    for (const bloc of blocs) {
      if (bloc.type === 'TEXTE') {
        const fragment = document.createElement('template');
        fragment.innerHTML = bloc.texte;
        if (fragment.content.querySelector('img, video, audio, iframe, object, embed, svg, picture, source')) {
          return 'Ajoutez les illustrations dans des blocs image séparés.';
        }
        if (!fragment.content.textContent?.trim() || bloc.texte.length > 1_000_000) {
          return 'Chaque bloc texte doit être non vide et contenir au maximum 1 000 000 caractères.';
        }
      } else if (!bloc.image || bloc.texte.length > 10000) {
        return 'Chaque illustration doit contenir une image et une légende de 10 000 caractères maximum.';
      }
    }

  return '';
}
