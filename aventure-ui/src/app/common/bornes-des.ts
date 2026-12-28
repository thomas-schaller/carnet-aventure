/** Même notation et mêmes limites que JetDes côté serveur. */
export function bornesDes(formule: string): { minimum: number; maximum: number } | null {
  const match = /^(\d{0,3})d(\d{1,4})([+-]\d{1,5})?$/i.exec(formule.replace(/\s/g, ''));
  if (!match) return null;
  const nombre = match[1] ? Number(match[1]) : 1;
  const faces = Number(match[2]);
  const modificateur = match[3] ? Number(match[3]) : 0;
  if (nombre < 1 || nombre > 100 || ![4, 6, 8, 10, 12, 20, 100].includes(faces)) return null;
  const minimumDe = faces === 10 || faces === 100 ? 0 : 1;
  return { minimum: nombre * minimumDe + modificateur, maximum: nombre * (faces - 1 + minimumDe) + modificateur };
}

