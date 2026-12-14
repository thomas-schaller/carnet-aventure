import { Creation, Guide, Schema, libelleChamp } from './gestion-personnage-api';
import { objet } from './creation-guidee';

export function definitionDnd(nom: 'classe' | 'historique' | 'espece', guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown> = {}) {
  const [champ, catalogue] = ({ classe: ['characterClass', 'classDefinitions'], historique: ['background', 'backgroundDefinitions'], espece: ['species', 'speciesDefinitions'] } as const)[nom];
  const data = objet(creation?.data), origine = objet(data['origin']);
  const id = saisie[champ] ?? origine[champ];
  const sauvegarde = objet(objet(data['donnees'])[nom]);
  if (sauvegarde['identifiant'] === id && sauvegarde['configuration']) return sauvegarde;
  const liste = objet(guide?.options)[catalogue];
  return objet(Array.isArray(liste) ? liste.find(v => objet(v)['identifiant'] === id) : undefined);
}

export const libellerChoix = (v: unknown, labels: Record<string, string>) => labels[String(v)] ?? libelleChamp(String(v));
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

/** Les lignes et les chemins proviennent du schéma publié par le service. */
export function partiesChoix(schema: Schema | undefined, labels: Record<string, string>) {
  return (schema?.['x-sections'] ?? []).map(section => {
    const partie = filtrer(schema, section.fields);
    return { id: section.id, titre: section.title, schema: partie, affichage: schemaAffichage(partie),
      rappels: section.facts.map(f => `${f.label} : ${f.values.map(v => libellerChoix(v, labels)).join(', ') || 'Aucune'}.`) };
  });
}

/** Projeter la saisie sur les champs de l'action, sans ajouter les données des autres étapes. */
export function corpsAction(schema: Schema | undefined, valeur: unknown): unknown {
  if (!schema?.properties) return valeur;
  const source = objet(valeur), resultat: Record<string, unknown> = {};
  for (const [nom, champ] of Object.entries(schema.properties)) {
    if (champ['x-hidden'] && 'x-hidden-value' in champ) resultat[nom] = structuredClone(champ['x-hidden-value']);
    else if (champ['x-clear-when-hidden'] && champ['x-hidden']) resultat[nom] = null;
    else if (source[nom] !== undefined) resultat[nom] = corpsAction(champ, source[nom]);
  }
  return resultat;
}
