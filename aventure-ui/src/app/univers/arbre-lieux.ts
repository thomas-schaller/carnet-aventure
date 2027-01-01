import { ResumeLieu } from '../common/lieu.model';

export function arbreLieux(lieux: ResumeLieu[]): (ResumeLieu & { profondeur: number })[] {
  const enfants = new Map<string | null, ResumeLieu[]>();
  for (const lieu of lieux) {
    const groupe = enfants.get(lieu.parentId) ?? [];
    groupe.push(lieu);
    enfants.set(lieu.parentId, groupe);
  }
  const pile = (enfants.get(null) ?? []).map(l => ({ ...l, profondeur: 0 })).reverse();
  const resultat: (ResumeLieu & { profondeur: number })[] = [];
  const visites = new Set<string>();
  while (pile.length) {
    const lieu = pile.pop()!;
    if (visites.has(lieu.id)) continue;
    visites.add(lieu.id);
    resultat.push(lieu);
    for (const enfant of [...(enfants.get(lieu.id) ?? [])].reverse()) {
      pile.push({ ...enfant, profondeur: lieu.profondeur + 1 });
    }
  }
  return resultat;
}

export function parentsPossibles(lieux: ResumeLieu[], id: string | null): ResumeLieu[] {
  if (!id) return lieux;
  const exclus = new Set([id]);
  const enfants = new Map<string, string[]>();
  for (const lieu of lieux) {
    if (lieu.parentId === null) continue;
    const groupe = enfants.get(lieu.parentId) ?? [];
    groupe.push(lieu.id);
    enfants.set(lieu.parentId, groupe);
  }
  const pile = [id];
  while (pile.length) {
    for (const enfant of enfants.get(pile.pop()!) ?? []) {
      if (!exclus.has(enfant)) { exclus.add(enfant); pile.push(enfant); }
    }
  }
  return lieux.filter(l => !exclus.has(l.id));
}
