import { Creation, Guide, Schema } from './gestion-personnage-api';

const objet = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const liste = (v: unknown): unknown[] => Array.isArray(v) ? v : [];

function contexte(guide: Guide | null, creation: Creation | null) {
  const options = objet(guide?.options), data = objet(creation?.data), donnees = objet(data['donnees']);
  const rangs = Object.fromEntries(Object.entries(objet(donnees['competences'])).map(([c, rang]) => [c, typeof rang === 'number' ? rang : Number(objet(options['skillRanks'])[String(rang)] ?? 0)]));
  const finaux = { ...rangs, ...objet(objet(donnees['preparation'])['rangsExperience']) };
  const combats = liste(options['combatSkills']).map(String).filter(c => Number(finaux[c]) > 0);
  return { options, data, donnees, rangs, combats };
}

export function armesInitiales(guide: Guide | null, creation: Creation | null, equipement: Record<string, unknown>): unknown[] {
  const { options, combats } = contexte(guide, creation);
  const articles = liste(options['equipmentCatalog']);
  const principales = combats.map(c => {
    const arme = liste(equipement['armes']).find(v => objet(v)['competence'] === c);
    return objet(articles.find(a => objet(a)['nom'] === objet(arme)['nom']))['identifiant'] ?? '';
  });
  const bagarre = liste(equipement['armes']).filter(v => !objet(v)['competence']).map(v => objet(articles.find(a => objet(a)['nom'] === objet(v)['nom']))['identifiant']).filter(Boolean);
  return [...principales, ...bagarre];
}

export function depenseExperience(guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown>): { depense: number; budget: number } | null {
  const { options, rangs } = contexte(guide, creation);
  const couts = objet(options['experienceCosts']);
  if (!Object.keys(couts).length) return null;
  let depense = 0;
  for (const [competence, cible] of Object.entries(objet(objet(saisie['experience'])['rangs']))) {
    const table = objet(couts[competence]);
    depense += Number(table[String(cible)] ?? Infinity) - Number(table[String(rangs[competence] ?? 0)] ?? 0);
  }
  return { depense, budget: Number(options['experienceBudget']) };
}

/** Restrictions du guide, affinées par les acquisitions déjà enregistrées. */
export function configurerAnneauUnique(schema: Schema, guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown>) {
  const { options, data, donnees, rangs, combats } = contexte(guide, creation);
  const noms = objet(options['nomsCompetences']);
  const culturel = objet(options['equipmentByCulture'])[String(objet(data['origin'])['culture'])];
  const niveaux = liste(options['livingStandards']);
  const niveau = niveaux.indexOf(donnees['niveauDeVie']);
  const articles = liste(options['equipmentCatalog']).filter(v => {
    const a = objet(v);
    return (!Array.isArray(culturel) || culturel.includes(a['identifiant'])) && (niveau < 0 || niveaux.indexOf(a['niveauDeVieMinimum']) <= niveau)
      && (a['categorie'] !== 'ARME' || !objet(a['arme'])['competence'] || combats.includes(String(objet(a['arme'])['competence'])));
  });
  const selection = schema.properties?.['equipement']?.properties?.['selection'];
  if (selection?.properties && niveaux.length) {
    for (const [nom, categorie] of Object.entries({ armure: 'ARMURE', casque: 'CASQUE', bouclier: 'BOUCLIER' })) {
      const s = selection.properties[nom];
      if (s) s.enum = [null, ...articles.filter(v => objet(v)['categorie'] === categorie).map(v => String(objet(v)['identifiant']))];
    }
    const armes = selection.properties['armes'];
    if (armes) {
      const bagarre = articles.filter(v => objet(v)['categorie'] === 'ARME' && !objet(objet(v)['arme'])['competence']);
      armes.minItems = combats.length; armes.maxItems = combats.length + bagarre.length; armes['x-fixed-items'] = combats.length;
      armes.description = 'Choisissez une arme pour chaque compétence de combat entraînée. Une arme de bagarre peut être ajoutée en complément.';
      armes.prefixItems = [...combats, ...bagarre.map(() => 'BAGARRE')].map(c => ({ type: 'string', title: c === 'BAGARRE' ? 'Arme de bagarre (facultatif)' : `Arme — ${noms[c] ?? c}`,
        enum: articles.filter(v => objet(v)['categorie'] === 'ARME' && (c === 'BAGARRE' ? !objet(objet(v)['arme'])['competence'] : objet(objet(v)['arme'])['competence'] === c)).map(v => String(objet(v)['identifiant'])) }));
    }
  }
  const experience = schema.properties?.['experience']?.properties?.['rangs'];
  const couts = objet(options['experienceCosts']);
  if (experience && Object.keys(couts).length) {
    const ordre = (experience.propertyNames?.enum ?? []).map(String);
    experience.properties = Object.fromEntries(Object.entries(couts).sort(([a], [b]) => ordre.indexOf(a) - ordre.indexOf(b)).map(([c, table]) => {
      const depart = rangs[c] ?? 0, t = objet(table);
      const choix = Object.keys(t).map(Number).filter(r => r >= depart);
      return [c, { type: 'integer', title: `${noms[c] ?? c} (rang actuel : ${depart})`, default: depart, enum: choix,
        'x-labels': Object.fromEntries(choix.map(r => [r, r === depart ? `Rang ${r} — inchangé` : `Rang ${r} — ${Number(t[String(r)]) - Number(t[String(depart)])} PX`])) } satisfies Schema];
    }));
  }
  const vertu = schema.properties?.['vertu'];
  if (vertu?.properties) {
    const choix = objet(saisie['vertu'])['vertu'];
    vertu.required = ['vertu', ...(choix === 'MASTERY' ? ['favorites'] : choix === 'PROWESS' ? ['seuil'] : [])];
    if (vertu.properties['favorites']) Object.assign(vertu.properties['favorites'], { 'x-hidden': choix !== 'MASTERY', 'x-choice-list': true, minItems: 2, maxItems: 2,
      items: { type: 'string', enum: Object.keys(noms).filter(c => !liste(options['combatSkills']).includes(c)) } });
    if (vertu.properties['seuil']) vertu.properties['seuil']['x-hidden'] = choix !== 'PROWESS';
  }
  const recompense = schema.properties?.['recompense'];
  if (recompense?.properties) {
    const choix = objet(saisie['recompense']), equipement = objet(objet(donnees['preparation'])['equipement']);
    const cibles = objet(options['rewardTargets']);
    const autorisees = liste(cibles[String(choix['recompense'])]).filter(c => c === 'ARME' ? liste(equipement['armes']).length : equipement[String(c).toLocaleLowerCase('fr')]);
    if (Object.keys(cibles).length && recompense.properties['cible']) recompense.properties['cible'].enum = autorisees as string[];
    recompense.required = ['recompense', 'cible', ...(choix['cible'] === 'ARME' ? ['arme'] : [])];
    if (recompense.properties['arme']) Object.assign(recompense.properties['arme'], { title: 'Arme à améliorer', 'x-hidden': choix['cible'] !== 'ARME',
      enum: liste(equipement['armes']).map((_, i) => i), 'x-labels': Object.fromEntries(liste(equipement['armes']).map((a, i) => [i, String(objet(a)['nom'])])) });
  }
}
