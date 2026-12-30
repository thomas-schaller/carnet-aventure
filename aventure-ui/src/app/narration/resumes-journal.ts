import { htmlResume } from './groupes-passages';
import { EntreeJournal } from '../common/journal.model';
import { PassageNarratif } from '../common/passage-narratif.model';

/** Chaque dialogue ou description interrompt le groupe de textes à résumer. */
export function resumesJournal(entrees: readonly EntreeJournal[]): PassageNarratif[] {
  const recit: PassageNarratif[] = [];
  for (const entree of entrees) {
    const passage = entree.passage;
    if (passage && !passage.texteLibre) {
      recit.push({ ...passage });
      continue;
    }
    const texte = passage?.texte ?? entree.contenu;
    const precedent = recit.at(-1);
    if (precedent?.texteLibre) {
      if (precedent.texteRiche || passage?.texteRiche) {
        precedent.texte = htmlResume(precedent) + htmlResume(passage ?? { id: entree.id, type: 'DESCRIPTION', texte });
        precedent.texteRiche = true;
      } else precedent.texte += '\n\n' + texte;
    } else {
      recit.push({ id: entree.id, type: 'DESCRIPTION', texteLibre: true, texteRiche: passage?.texteRiche, texte });
    }
  }
  return recit;
}
