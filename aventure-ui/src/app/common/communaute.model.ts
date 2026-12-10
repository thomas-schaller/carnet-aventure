import { CadrageImage, Personnage } from './personnage.model';

export type TailleCommunaute = 'VILLAGE' | 'BOURGADE' | 'VILLE';

export const TAILLES_COMMUNAUTE: Record<TailleCommunaute, string> = {
  VILLAGE: 'Village', BOURGADE: 'Bourgade', VILLE: 'Ville',
};

export interface Communaute {
  id?: string;
  nom: string;
  image?: string | null;
  imageCadrage?: CadrageImage | null;
  taille: TailleCommunaute | null;
  description?: string | null;
  ponderation?: number;
  dirigeant?: Personnage | null;
  individusNotables?: Personnage[];
  calamiteActuelle?: string | null;
  traitsDistinctifs?: string[];
  estCelebrePour?: string | null;
  lieuxInteret?: string[];
  valeurObjetLePlusCher?: number | null;
}

export interface SaisieCommunaute {
  nom: string;
  taille: TailleCommunaute;
  description: string;
  traitsDistinctifs: string[];
  estCelebrePour: string;
  calamiteActuelle: string;
  lieuxInteret: string[];
  valeurObjetLePlusCher: number | null;
  dirigeantId: string | null;
  individusNotablesIds: string[];
}
