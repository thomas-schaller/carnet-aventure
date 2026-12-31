import { groupesPassages, htmlResume } from './groupes-passages';
import { PassageNarratif } from '../common/passage-narratif.model';

const p = (type: PassageNarratif['type'], texte = 'Texte'): PassageNarratif => ({ id: crypto.randomUUID(), type, texte });
describe('Groupes narratifs', () => {
  it('encadre ensemble les dialogues consécutifs sans traverser un résumé ou une description', () => {
    const dialogues = [p('DIALOGUE'), p('DIALOGUE'), p('DIALOGUE')];
    const description = p('DESCRIPTION'); const suivant = p('DIALOGUE');
    const groupes = groupesPassages([...dialogues, description, suivant]);
    expect(groupes).toEqual([dialogues, [description], [suivant]]);
  });
  it('échappe les anciens textes et préserve le HTML des résumés riches', () => {
    expect(htmlResume(p('DESCRIPTION', '<script>Texte</script>\nSuite'))).toBe('<p>&lt;script&gt;Texte&lt;/script&gt;<br>Suite</p>');
    const riche = { ...p('DESCRIPTION', '<p><strong>Texte</strong><em>Suite</em><img src="image"></p>'), texteLibre: true, texteRiche: true };
    expect(htmlResume(riche)).toBe(riche.texte);
  });
});
