import { arbreLieux, parentsPossibles } from './arbre-lieux';

describe('arbre des lieux', () => {
  const lieux = [
    { id: 'a', parentId: null, nom: 'Région', type: null },
    { id: 'b', parentId: 'a', nom: 'Ville', type: null },
    { id: 'c', parentId: 'b', nom: 'Rue', type: null },
    { id: 'd', parentId: null, nom: 'Autre', type: null },
  ];
  it('ordonne les descendants après leur parent', () => {
    expect(arbreLieux(lieux).map(l => [l.id, l.profondeur])).toEqual([['a', 0], ['b', 1], ['c', 2], ['d', 0]]);
  });
  it('exclut le lieu et ses descendants des parents possibles', () => {
    expect(parentsPossibles(lieux, 'b').map(l => l.id)).toEqual(['a', 'd']);
  });
});
