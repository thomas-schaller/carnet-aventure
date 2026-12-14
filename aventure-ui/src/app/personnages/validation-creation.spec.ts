import { HttpErrorResponse } from '@angular/common/http';
import { erreursChoix } from './validation-creation';
import { messageErreur } from './gestion-personnage-api';

describe('Explications des choix de création', () => {
  it('explique le nombre de choix manquants et les doublons', () => {
    const schema = { type: 'array', title: 'Particularités', 'x-choice-list': true, minItems: 2, maxItems: 2, items: { type: 'string', enum: ['CURIEUX', 'FIDELE'] } };
    expect(erreursChoix(schema, ['CURIEUX'])[0].message).toContain('exactement 2 choix (1 actuellement)');
    expect(erreursChoix(schema, ['CURIEUX', 'CURIEUX'])[0].message).toContain('chaque choix doit être différent');
    expect(erreursChoix(schema, ['CURIEUX', 'FIDELE'])).toEqual([]);
  });
  it('nomme le champ manquant sans signaler les données cachées ou une absence autorisée', () => {
    const schema = { type: 'object', required: ['version', 'age', 'armure', 'magie'], properties: {
      age: { type: 'integer', minimum: 1 }, armure: { type: 'string', enum: [null, 'CUIR'] }, magie: { type: 'string', 'x-hidden': true },
    } };
    expect(erreursChoix(schema, { armure: null }).map(e => e.message)).toEqual(['Âge : renseignez ce champ.']);
    expect(erreursChoix(schema, { age: 0, armure: null })[0].message).toContain('valeur minimale est 1');
    expect(erreursChoix(schema, { age: 40, armure: null })).toEqual([]);
  });
  it('localise l’arme obligatoire dans un tableau à choix conditionnels', () => {
    const schema = { type: 'array', minItems: 2, items: { type: 'string' }, prefixItems: [
      { type: 'string', title: 'Arme — Arcs', enum: ['ARC'] }, { type: 'string', title: 'Arme — Épées', enum: ['EPEE'] },
    ] };
    expect(erreursChoix(schema, ['ARC', ''])[0]).toEqual({ chemin: '.1', message: 'Arme — Épées : sélectionnez une proposition.' });
  });
});

describe('Messages du gestionnaire', () => {
  it('décode ProblemDetail sous forme d’objet ou de texte JSON, même encodé deux fois', () => {
    for (const error of [{ detail: 'Choisir une arme entraînée.' }, JSON.stringify({ detail: 'Choisir une arme entraînée.' }), JSON.stringify(JSON.stringify({ detail: 'Choisir une arme entraînée.' }))]) {
      expect(messageErreur(new HttpErrorResponse({ status: 422, error }))).toBe('Choisir une arme entraînée.');
    }
  });
  it('explique les erreurs réseau sans afficher un message technique anglais ou une page HTML', () => {
    expect(messageErreur(new HttpErrorResponse({ status: 0 }))).toContain('Impossible de joindre le serveur');
    expect(messageErreur(new HttpErrorResponse({ status: 502, error: '<html>Bad Gateway</html>' }))).toContain('indisponible');
  });
});
