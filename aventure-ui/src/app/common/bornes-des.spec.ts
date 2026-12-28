import { bornesDes } from './bornes-des';

describe('Bornes des jets de dés', () => {
  it.each([
    ['1d20', 1, 20], ['2d6+3', 5, 15], ['2d6-4', -2, 8],
    [' d100 ', 0, 99], [' 3D8 + 2 ', 5, 26], ['100d100-99999', -99999, -90099],
  ])('calcule les totaux de %s, modificateur compris', (formule, minimum, maximum) => {
    expect(bornesDes(formule as string)).toEqual({ minimum, maximum });
  });
  it.each(['', 'abc', '0d6', '101d6', '1d1', '1d1001', '1d1000', '1d7', '2d6+', '2d6+3d8', '1d6+100000'])('ne présente pas de bornes pour %s', formule => {
    expect(bornesDes(formule)).toBeNull();
  });
});

