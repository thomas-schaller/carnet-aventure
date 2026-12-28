export interface ChoixTablesMots { tableMots: string; secondeTableMots: string; }
export type ContexteMots = 'INITIALISATION' | 'JOURNAL' | 'CREATION_SCENE';
export type TypeEntreeJournal = 'NOTE' | 'ORACLE' | 'DES' | 'ACTION_PJ' | 'EVENEMENT_ALEATOIRE' | 'TEST_SCENE' | 'CREATION_SCENE' | 'MOTS';
export interface EntreeJournal {
  id: string; date: string; numeroScene: number; type: TypeEntreeJournal;
  contenu: string; donnees: Record<string, string>;
}
export interface VueJournal { numeroScene: number; chaos: number; entrees: EntreeJournal[]; resume: string; }
export interface ChoixAction {
  caracteristique: string; competence: string; seuil: number;
  mode: 'NORMAL' | 'FAVORABLE' | 'DEFAVORABLE'; modificateur: number; desBonus: number;
  fatigue: boolean; melancolique: boolean; sauvegarde?: boolean;
}
export interface CommandeJournal {
  id: string; numeroScene: number; type: TypeEntreeJournal;
  contenu?: string; formule?: string; probabilite?: string; personnageId?: string;
  resolution?: boolean; choix?: ChoixAction; desJoueur?: { faces: number; valeurs: readonly number[] }[]; tableMots?: string; secondeTableMots?: string; contexteMots?: ContexteMots;
}
