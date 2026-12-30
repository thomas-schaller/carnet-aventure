import { PassageNarratif } from './passage-narratif.model';
import type { DemandeTestPersonnage } from '@thomas-schaller/personnage-core';
export interface ChoixTablesMots { tableMots: string; secondeTableMots: string; }
export type ContexteMots = 'INITIALISATION' | 'JOURNAL' | 'CREATION_SCENE';
export type TypeEntreeJournal = 'NOTE' | 'ORACLE' | 'DES' | 'ACTION_PJ' | 'EVENEMENT_ALEATOIRE' | 'TEST_SCENE' | 'CREATION_SCENE' | 'MOTS' | 'DIALOGUE' | 'DESCRIPTION';
export interface EntreeJournal {
  id: string; date: string; numeroScene: number; type: TypeEntreeJournal;
  passage?: PassageNarratif | null;
  contenu: string; donnees: Record<string, string>;
}
export interface VueJournal { numeroScene: number; chaos: number; entrees: EntreeJournal[]; resume: string; }
export interface CommandeJournal {
  id: string; numeroScene: number; type: TypeEntreeJournal;
  passage?: PassageNarratif;
  contenu?: string; formule?: string; probabilite?: string; personnageId?: string;
  resolution?: boolean; choix?: DemandeTestPersonnage; ficheId?: string; desTest?: number[][]; tableMots?: string; secondeTableMots?: string; contexteMots?: ContexteMots;
}

