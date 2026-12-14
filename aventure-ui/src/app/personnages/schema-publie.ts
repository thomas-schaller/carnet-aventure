import { Schema } from './gestion-personnage-api';

const objet = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const lire = (v: unknown, chemin: string): unknown => chemin.split('.').reduce((courant: unknown, nom) => objet(courant)[nom], v);

/** Appliquer les variantes déclarées par le service, sans connaître le système de règles. */
export function schemaPublie(source: Schema, valeur: unknown): Schema {
  const resultat = structuredClone(source);
  function fusionner(cible: Record<string, unknown>, ajout: Record<string, unknown>) {
    for (const [nom, v] of Object.entries(ajout)) {
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
        const enfant = objet(cible[nom]); cible[nom] = enfant; fusionner(enfant, objet(v));
      } else cible[nom] = structuredClone(v);
    }
  }
  for (const variante of source['x-variants'] ?? []) {
    if (JSON.stringify(lire(valeur, variante.path)) === JSON.stringify(variante.value)) {
      fusionner(resultat as Record<string, unknown>, variante.schema as Record<string, unknown>);
    }
  }
  return resultat;
}

/** Les coûts et le total sont publiés ; le client additionne les choix du formulaire. */
export function budgetPublie(schema: Schema | undefined, valeur: unknown) {
  const budget = schema?.['x-budget'];
  if (!budget) return null;
  let depense = 0;
  for (const [champ, v] of Object.entries(objet(lire(valeur, budget.path)))) depense += budget.costs[champ]?.[String(v)] ?? Infinity;
  return { depense, budget: budget.total, titre: budget.title };
}
