import { Creation, Schema } from './gestion-personnage-api';

const objet = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};

/** Dés produits par le carnet, ou relus dans une répartition déjà enregistrée. */
export function tiragesCaracteristiques(creation: Creation | null): number[][] {
  const tirages = objet(objet(creation?.data)['donnees'])['tiragesCaracteristiques'];
  return Array.isArray(tirages) && tirages.length === 6 && tirages.every(t => Array.isArray(t) && t.length === 4 && t.every(d => Number.isInteger(d) && d >= 1 && d <= 6))
    ? tirages as number[][] : [];
}

export function valeurTirage(des: number[]): number {
  return [...des].sort((a, b) => b - a).slice(0, 3).reduce((s, d) => s + d, 0);
}

export function configurerCaracteristiques(schema: Schema, creation: Creation | null, saisie: Record<string, unknown>) {
  const dnd = schema.properties?.['dnd'];
  const champs = dnd?.properties;
  if (!champs) return;
  const methode = objet(saisie['dnd'])['methode'] ?? 'TABLEAU_STANDARD';
  if (champs['methode']) {
    champs['methode'].default = 'TABLEAU_STANDARD';
    dnd!.properties = { methode: champs['methode'], ...champs };
  }
  const bonus = champs['bonuses'];
  if (bonus) {
    const noms = bonus.propertyNames?.enum?.map(String) ?? Object.keys(bonus.properties ?? {});
    bonus.properties = Object.fromEntries(noms.map(nom => [nom, {
      type: 'integer', enum: [0, 1, 2], default: 0,
      'x-labels': { '0': 'Aucun bonus', '1': '+1', '2': '+2' },
    }]));
    bonus.required = [];
    bonus.description = 'Choisissez +2 sur une caractéristique et +1 sur une autre, en laissant la troisième sur « Aucun bonus », ou choisissez +1 sur chacune des trois caractéristiques.';
  }
  const scores = champs['scores'];
  if (!scores || methode !== 'TIRAGE_AUX_DES') return;
  const tirages = tiragesCaracteristiques(creation);
  scores['x-hidden'] = !tirages.length;
  scores.description = 'Attribuez chaque tirage à une caractéristique, avant les bonus d’historique. Les tirages de même valeur restent distincts grâce à leur numéro. Un tirage attribué disparaît des autres listes ; choisissez « Choisir… » pour le libérer.';
  scores['x-roll-values'] = tirages.map(valeurTirage);
  const noms = scores.propertyNames?.enum?.map(String) ?? Object.keys(scores.properties ?? {});
  const valeurs = [...new Set(tirages.map(valeurTirage))];
  scores.properties = Object.fromEntries(noms.map(nom => [nom, { type: 'integer', enum: valeurs }]));
  scores.required = noms;
}

/** Une caractéristique sans bonus ne doit pas figurer dans la carte envoyée au service. */
export function nettoyerBonus(saisie: Record<string, unknown>): Record<string, unknown> {
  const dnd = objet(saisie['dnd']);
  if (!('bonuses' in dnd)) return saisie;
  const bonuses = Object.fromEntries(Object.entries(objet(dnd['bonuses'])).filter(([, v]) => v !== 0 && v !== null && v !== undefined && v !== ''));
  return { ...saisie, dnd: { ...dnd, bonuses } };
}

export function problemesBonus(saisie: Record<string, unknown>, schema: Schema | undefined): string[] {
  const bonus = schema?.properties?.['dnd']?.properties?.['bonuses'];
  if (!bonus) return [];
  const valeurs = objet(objet(nettoyerBonus(saisie)['dnd'])['bonuses']);
  const autorises = Object.keys(bonus.properties ?? {});
  if (autorises.length && Object.keys(valeurs).some(n => !autorises.includes(n))) return ['Bonus d’historique : utilisez uniquement les caractéristiques proposées par votre historique.'];
  const repartition = Object.values(valeurs).sort();
  return JSON.stringify(repartition) === '[1,2]' || JSON.stringify(repartition) === '[1,1,1]' ? []
    : ['Bonus d’historique : choisissez +2 et +1 sur deux caractéristiques différentes, ou +1 sur chacune des trois. Laissez les autres sur « Aucun bonus ».'];
}

export function reprendreTirages(saisie: Record<string, unknown>, creation: Creation | null): Record<string, unknown> {
  if (creation?.system !== 'DND_2024' || !saisie['dnd']) return saisie;
  const dnd = objet(saisie['dnd']);
  return { ...saisie, dnd: { ...dnd, tirages: dnd['methode'] === 'TIRAGE_AUX_DES' ? tiragesCaracteristiques(creation) : [] } };
}

export function problemesTirage(saisie: Record<string, unknown>, creation: Creation | null): string[] {
  if (creation?.system !== 'DND_2024') return [];
  const dnd = objet(saisie['dnd']);
  if (dnd['methode'] !== 'TIRAGE_AUX_DES') return [];
  const tirages = tiragesCaracteristiques(creation);
  if (!tirages.length) return ['Caractéristiques : cliquez sur « Lancer les dés » pour générer les six résultats dans le carnet.'];
  const scores = Object.values(objet(dnd['scores']));
  if (scores.length !== 6 || scores.some(v => typeof v !== 'number')) return [];
  const attendus = tirages.map(valeurTirage).sort((a, b) => a - b);
  return [...scores].sort((a, b) => Number(a) - Number(b)).some((v, i) => v !== attendus[i])
    ? ['Caractéristiques : répartissez exactement les six résultats tirés, sans réutiliser un résultat supplémentaire.'] : [];
}
