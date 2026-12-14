import { Action, Creation, EtapeCreation, Guide, Schema, libelleChamp } from './gestion-personnage-api';
import { aplatirEtapes, objet, schemaEtape, valeursAction } from './creation-guidee';
import { erreursChoix } from './validation-creation';

export const MAITRISES_ORIGINES = 'MAITRISES_ORIGINES';
export const EQUIPEMENT_ORIGINES = 'EQUIPEMENT_ORIGINES';
export const groupeOrigines = (id: string) => [MAITRISES_ORIGINES, EQUIPEMENT_ORIGINES].includes(id);
export function regroupeOrigines(guide: Guide | null) {
  return guide?.system === 'DND_2024' && !!guide.actions['choose-skills'] && !!guide.actions['choose-background-equipment'] && !!guide.actions['save-preparation'];
}
export function cibleOrigines(id: string | null | undefined, guide: Guide | null): string {
  if (!regroupeOrigines(guide)) return id ?? '';
  if (['DON_HISTORIQUE', 'MAITRISES_HISTORIQUE', 'COMPETENCES_CLASSE'].includes(id ?? '')) return MAITRISES_ORIGINES;
  if (id === 'EQUIPEMENT_HISTORIQUE') return EQUIPEMENT_ORIGINES;
  return id ?? '';
}
export function organiserOrigines(etapes: EtapeCreation[], guide: Guide | null): EtapeCreation[] {
  if (!regroupeOrigines(guide)) return etapes;
  const toutes = aplatirEtapes(etapes);
  const retirees = new Set(['DON_HISTORIQUE', 'MAITRISES_HISTORIQUE', 'COMPETENCES_CLASSE', 'EQUIPEMENT_HISTORIQUE']);
  const copier = (e: EtapeCreation): EtapeCreation => ({ ...e, substeps: (e.substeps ?? []).filter(s => !retirees.has(s.id)).map(copier) });
  const resultat = etapes.filter(e => !retirees.has(e.id)).map(copier);
  const historique = aplatirEtapes(resultat).find(e => e.id === 'HISTORIQUE');
  const groupes: EtapeCreation[] = [
    { id: MAITRISES_ORIGINES, label: 'Maîtrises et don', actionIds: ['choose-skills', 'save-preparation'] },
    { id: EQUIPEMENT_ORIGINES, label: 'Équipement de départ', actionIds: ['choose-background-equipment', 'save-preparation'] },
  ];
  if (historique) historique.substeps = [...groupes, ...(historique.substeps ?? [])];
  else if (toutes.length) resultat.push(...groupes);
  return resultat;
}

export function definitionDnd(nom: 'classe' | 'historique' | 'espece', guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown> = {}) {
  const [champ, catalogue] = ({ classe: ['characterClass', 'classDefinitions'], historique: ['background', 'backgroundDefinitions'], espece: ['species', 'speciesDefinitions'] } as const)[nom];
  const data = objet(creation?.data), origine = objet(data['origin']);
  const id = saisie[champ] ?? origine[champ];
  const sauvegarde = objet(objet(data['donnees'])[nom]);
  if (sauvegarde['identifiant'] === id && sauvegarde['configuration']) return sauvegarde;
  const liste = objet(guide?.options)[catalogue];
  return objet(Array.isArray(liste) ? liste.find(v => objet(v)['identifiant'] === id) : undefined);
}

export interface PartieOrigines { id: string; titre: string; rappels: string[]; schema: Schema; }
const liste = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
export function libellerChoix(v: unknown, labels: Record<string, string>) { return labels[String(v)] ?? libelleChamp(String(v)); }
function filtrer(schema: Schema | undefined, chemins: string[]): Schema {
  const properties: Record<string, Schema> = {};
  for (const [nom, enfant] of Object.entries(schema?.properties ?? {})) {
    if (chemins.includes(nom)) properties[nom] = enfant;
    else {
      const suite = chemins.filter(c => c.startsWith(nom + '.')).map(c => c.slice(nom.length + 1));
      if (suite.length) properties[nom] = filtrer(enfant, suite);
    }
  }
  return { ...schema, type: 'object', properties, required: (schema?.required ?? []).filter(n => n in properties) };
}
export function fusionnerSchemas(...schemas: Schema[]): Schema {
  const properties: Record<string, Schema> = {};
  for (const s of schemas) for (const [nom, enfant] of Object.entries(s.properties ?? {})) {
    properties[nom] = properties[nom]?.properties && enfant.properties ? fusionnerSchemas(properties[nom], enfant) : enfant;
  }
  return { type: 'object', properties, required: [...new Set(schemas.flatMap(s => s.required ?? []))] };
}
export function schemaModifiable(s: Schema): boolean {
  if (s['x-hidden']) return false;
  if (s.properties) return Object.values(s.properties).some(schemaModifiable);
  if (s['x-single-item']) return schemaModifiable(s.items ?? {});
  return s.maxItems !== 0;
}
/** Enlever uniquement les conteneurs vides de l’affichage, en gardant le schéma complet pour la validation. */
export function schemaAffichage(s: Schema): Schema {
  if (!s.properties) return s;
  const properties = Object.fromEntries(Object.entries(s.properties).filter(([, enfant]) => schemaModifiable(enfant)).map(([nom, enfant]) => [nom, schemaAffichage(enfant)]));
  return { ...s, properties, required: (s.required ?? []).filter(n => n in properties) };
}
export function valeursOrigines(id: string, actions: Action[], creation: Creation | null, guide: Guide | null) {
  const ids = id === MAITRISES_ORIGINES ? ['save-preparation', 'choose-skills'] : ['save-preparation', 'choose-background-equipment'];
  return Object.assign({}, ...ids.map(i => actions.find(a => a.id === i)).filter((a): a is Action => !!a).map(a => valeursAction(a, creation, guide))) as Record<string, unknown>;
}
export function prochaineOrigines(creation: Creation, guide: Guide | null, actions: Action[], labels: Record<string, string>) {
  const suivante = cibleOrigines(creation.nextStep, guide);
  if (!regroupeOrigines(guide) || ['CLASSE', 'HISTORIQUE'].includes(suivante) || !objet(objet(creation.data)['origin'])['background']) return suivante;
  for (const id of [MAITRISES_ORIGINES, EQUIPEMENT_ORIGINES]) {
    const valeurs = valeursOrigines(id, actions, creation, guide);
    const schema = fusionnerSchemas(...partiesOrigines(id, actions, guide, creation, valeurs, labels).map(p => p.schema));
    if (erreursChoix(schema, valeurs).length) return id;
  }
  return suivante;
}
export function schemaFinitions(schema: Schema | undefined, etape: string, guide: Guide | null) {
  if (!schema || !regroupeOrigines(guide)) return schema;
  if (etape === 'APTITUDES_CLASSE') return filtrer(schema, ['preparation.capacites.ordre', 'preparation.capacites.styleCombat', 'preparation.capacites.invocation', 'preparation.capacites.bottesArmes', 'preparation.capacites.langueRoublard']);
  if (etape === 'EQUIPEMENT_CLASSE') return filtrer(schema, ['preparation.armurePortee', 'preparation.bouclierEquipe', 'preparation.achats']);
  return schema;
}
export function partiesOrigines(id: string, actions: Action[], guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown>, labels: Record<string, string>): PartieOrigines[] {
  const creerSchema = (actionId: string, etape: string) => {
    const action = actions.find(a => a.id === actionId);
    return action ? schemaEtape(action, etape, guide, creation, saisie) : undefined;
  };
  const classe = definitionDnd('classe', guide, creation), historique = definitionDnd('historique', guide, creation);
  const c = objet(classe['configuration']), h = objet(historique['configuration']);
  const noms = (v: unknown) => liste(v).map(x => libellerChoix(x, labels)).join(', ') || 'Aucune';
  const p = creerSchema('save-preparation', id)!;
  if (id === EQUIPEMENT_ORIGINES) return [
    { id: 'historique', titre: `Équipement de l’historique — ${historique['nom'] ?? 'Historique'}`, rappels: [], schema: fusionnerSchemas(filtrer(creerSchema('choose-background-equipment', id), ['equipementHistorique']), filtrer(p, ['preparation.outilEquipementHistorique'])) },
    { id: 'classe', titre: `Équipement de la classe — ${classe['nom'] ?? 'Classe'}`, rappels: [], schema: filtrer(p, ['preparation.equipementClasse', 'preparation.outilEquipementClasse']) },
  ];
  const competences = creerSchema('choose-skills', id);
  const outils = creerSchema('save-preparation', 'MAITRISES_HISTORIQUE');
  const don = creerSchema('save-preparation', 'DON_HISTORIQUE');
  const parties: PartieOrigines[] = [
    { id: 'historique', titre: `Historique — ${historique['nom'] ?? 'Historique'}`, rappels: [`Compétences acquises : ${noms(h['competencesMaitrisees'])}.`, `Outils acquis : ${noms(h['outilsMaitrises'])}.`, `Don : ${libellerChoix(h['donOrigine'] ?? 'Aucun', labels)}.`], schema: fusionnerSchemas(filtrer(outils, ['preparation.capacites.outilsHistorique']), filtrer(don, ['preparation.dons'])) },
    { id: 'classe', titre: `Classe — ${classe['nom'] ?? 'Classe'}`, rappels: [`Outils acquis : ${noms(c['outilsMaitrises'])}.`], schema: fusionnerSchemas(filtrer(competences, ['competencesClasse']), filtrer(p, ['preparation.capacites.outilsClasse'])) },
  ];
  const aptitudes = filtrer(p, ['preparation.capacites.expertises']);
  if (schemaModifiable(aptitudes)) parties.push({ id: 'aptitudes', titre: 'Aptitudes de classe — Expertise', rappels: ['Choisissez parmi les compétences maîtrisées ci-dessus.'], schema: aptitudes });
  return parties;
}

/** Corps propres à chaque route, sans envoyer les champs des autres opérations. */
export function operationsOrigines(id: string, saisie: Record<string, unknown>, schema?: Schema) {
  if (id === MAITRISES_ORIGINES) return [
    { id: 'choose-skills', body: { competencesClasse: saisie['competencesClasse'] } },
    { id: 'save-preparation', body: { preparation: saisie['preparation'] } },
  ];
  const preparation = { ...objet(saisie['preparation']) };
  for (const nom of ['outilEquipementClasse', 'outilEquipementHistorique']) {
    if (schema?.properties?.['preparation']?.properties?.[nom]?.['x-hidden']) preparation[nom] = null;
  }
  return [
    { id: 'choose-background-equipment', body: { equipementHistorique: saisie['equipementHistorique'] } },
    { id: 'save-preparation', body: { preparation } },
  ];
}
