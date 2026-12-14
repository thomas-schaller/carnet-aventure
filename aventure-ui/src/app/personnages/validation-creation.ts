import { libelleChamp, Schema } from './gestion-personnage-api';

export interface ErreurChoix { chemin: string; message: string; }
const objet = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};

/** Les mêmes diagnostics expliquent les champs et la disponibilité du bouton Continuer. */
export function erreursChoix(schema: Schema | undefined, valeur: unknown, label = '', labels: Record<string, string> = {}, obligatoire = false, chemin = ''): ErreurChoix[] {
  if (!schema || schema['x-hidden']) return [];
  const titre = (label || schema.title || 'Ce choix').replace(/\s+\*$/, '');
  const erreur = (message: string): ErreurChoix[] => [{ chemin, message: `${titre} : ${message}` }];
  const type = Array.isArray(schema.type) ? schema.type.find(t => t !== 'null') : schema.type;
  const v = valeur === undefined ? schema.default : valeur;
  const absent = v === undefined || v === null || (typeof v === 'string' && !v.trim());
  const nulAutorise = v === null && (schema.enum?.includes(null) || (Array.isArray(schema.type) && schema.type.includes('null')));
  if (obligatoire && absent && !nulAutorise && type !== 'object' && type !== 'array') {
    return erreur(schema.enum?.length === 0 ? 'aucune proposition disponible. Rechargez les choix du service.' : schema.enum ? 'sélectionnez une proposition.' : 'renseignez ce champ.');
  }
  if (type === 'array' || schema.items) {
    const valeurs = Array.isArray(v) ? v : [];
    const min = schema.minItems ?? 0, max = schema.maxItems ?? Infinity;
    const erreurs: ErreurChoix[] = [];
    if (valeurs.length < min || valeurs.length > max) erreurs.push(...erreur(min === max
      ? `choisissez exactement ${min} choix (${valeurs.length} actuellement).`
      : valeurs.length < min ? `ajoutez au moins ${min} choix (${valeurs.length} actuellement).` : `gardez au maximum ${max} choix.`));
    if ((schema['x-choice-list'] || schema.uniqueItems) && new Set(valeurs.map(v => JSON.stringify(v))).size !== valeurs.length) erreurs.push(...erreur('chaque choix doit être différent.'));
    (schema['x-single-item'] ? valeurs.slice(0, 1) : valeurs).forEach((element, i) => {
      const enfant = schema.prefixItems?.[i] ?? schema.items;
      erreurs.push(...erreursChoix(enfant, element, enfant?.title ?? `${titre} ${i + 1}`, labels, true, `${chemin}.${i}`));
    });
    return erreurs;
  }
  if (schema.properties) {
    const erreurs = Object.entries(schema.properties).filter(([nom]) => !['version', 'system'].includes(nom)).flatMap(([nom, enfant]) => {
      const nomChamp = enfant.title ?? labels[nom] ?? libelleChamp(nom);
      const contexte = titre === 'Ce choix' || titre === 'Choix de cette étape' || titre === 'Préparation' ? nomChamp : `${titre} — ${nomChamp}`;
      return erreursChoix(enfant, objet(v)[nom], contexte, labels, schema.required?.includes(nom) ?? false, chemin ? `${chemin}.${nom}` : nom);
    });
    if (obligatoire && absent && !erreurs.length && !nulAutorise) return erreur('complétez les choix de cette rubrique.');
    return erreurs;
  }
  if (schema.propertyNames?.enum) return Object.entries(objet(v)).flatMap(([nom, element]) => erreursChoix(typeof schema.additionalProperties === 'object' ? schema.additionalProperties : undefined, element, labels[nom] ?? libelleChamp(nom), labels, false, `${chemin}.${nom}`));
  if (schema.enum && v !== undefined && !schema.enum.includes(v as string)) return erreur('la sélection n’est pas proposée pour ce personnage. Choisissez une autre proposition.');
  if (v !== undefined && v !== null && (type === 'integer' || type === 'number')) {
    if (typeof v !== 'number' || !Number.isFinite(v) || (type === 'integer' && !Number.isInteger(v))) return erreur(type === 'integer' ? 'saisissez un nombre entier.' : 'saisissez un nombre valide.');
    if (schema.minimum !== undefined && v < schema.minimum) return erreur(`la valeur minimale est ${schema.minimum}.`);
  }
  return [];
}
