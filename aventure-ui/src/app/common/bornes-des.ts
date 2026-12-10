/** Même notation et mêmes limites que JetDes côté serveur. */
export function bornesDes(formule: string): { minimum: number; maximum: number } | null {
  const match = /^(\d{0,3})d(\d{1,4})([+-]\d{1,5})?$/i.exec(formule.replace(/\s/g, ''));
  if (!match) return null;
  const nombre = match[1] ? Number(match[1]) : 1;
  const faces = Number(match[2]);
  const modificateur = match[3] ? Number(match[3]) : 0;
  if (nombre < 1 || nombre > 100 || faces < 2 || faces > 1000) return null;
  return { minimum: nombre + modificateur, maximum: nombre * faces + modificateur };
}
