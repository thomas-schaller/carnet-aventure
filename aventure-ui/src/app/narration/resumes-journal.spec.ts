import { resumesJournal } from './resumes-journal';
import { EntreeJournal } from '../common/journal.model';
import { PassageNarratif } from '../common/passage-narratif.model';

const note = (texte: string, passage?: PassageNarratif): EntreeJournal => ({ id: crypto.randomUUID(), date: '', numeroScene: 1, type: 'NOTE', contenu: texte, donnees: {}, passage });
const dialogue = (texte: string): PassageNarratif => ({ id: crypto.randomUUID(), type: 'DIALOGUE', texte, personnageId: 'p', nom: 'Inconnu' });

describe('Résumés du journal', () => {
  it('regroupe textes, dialogue, textes, dialogue en résumé, dialogue, résumé, dialogue', () => {
    const premier = dialogue('Bonjour'); const second = dialogue('Halte');
    const entrees = [note('Arrivée'), note('Le pont'), note('', premier), note('Attaque'), note('Victoire'), note('', second)];
    const recit = resumesJournal(entrees);
    expect(recit.map(p => p.texte)).toEqual(['Arrivée\n\nLe pont', 'Bonjour', 'Attaque\n\nVictoire', 'Halte']);
    expect(recit.map(p => !!p.texteLibre)).toEqual([true, false, true, false]);
    recit[0].texte = 'Une arrivée au pont.';
    expect(entrees[0].contenu).toBe('Arrivée');
    expect(recit[1]).toEqual(premier);
  });
  it('sépare aussi les résumés par une description et regroupe le texte libre du journal', () => {
    const description: PassageNarratif = { id: crypto.randomUUID(), type: 'DESCRIPTION', texte: 'La forteresse', image: 'image' };
    const libre: PassageNarratif = { id: crypto.randomUUID(), type: 'DESCRIPTION', texteLibre: true, texte: 'Le combat' };
    expect(resumesJournal([note('La route'), note('', libre), note('', description), note('La suite')]).map(p => p.texte))
      .toEqual(['La route\n\nLe combat', 'La forteresse', 'La suite']);
    expect(resumesJournal([])).toEqual([]);
  });
});
