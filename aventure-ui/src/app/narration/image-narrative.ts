export const TYPES_IMAGE_NARRATIVE = ['image/png', 'image/jpeg', 'image/webp'];
export const TAILLE_IMAGE_NARRATIVE = 5 * 1024 * 1024;

export function imageNarrativeValide(fichier: File): boolean {
  return TYPES_IMAGE_NARRATIVE.includes(fichier.type) && fichier.size > 0 && fichier.size <= TAILLE_IMAGE_NARRATIVE;
}
