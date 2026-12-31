import { PassageNarratif } from '../common/passage-narratif.model';

export function groupesPassages(passages: readonly PassageNarratif[]): PassageNarratif[][] {
  const groupes: PassageNarratif[][] = [];
  for (const p of passages) {
    const dernier = groupes.at(-1);
    if (p.type === 'DIALOGUE' && dernier?.[0].type === 'DIALOGUE') dernier.push(p);
    else groupes.push([p]);
  }
  return groupes;
}

export function htmlResume(p: PassageNarratif): string {
  if (p.texteRiche) return p.texte;
  return '<p>' + p.texte.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;').replaceAll('\n', '<br>') + '</p>';
}
