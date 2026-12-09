export type SystemeJeu = 'ANNEAU_UNIQUE_V2' | 'DND_5E_2024';

export const LIBELLES_SYSTEMES_JEU: Record<SystemeJeu, string> = {
  ANNEAU_UNIQUE_V2: 'L’Anneau Unique v2',
  DND_5E_2024: 'D&D 5e (2024)',
};

export interface DefinitionSysteme {
  id: SystemeJeu;
  libelle: string;
  caracteristiques: string[];
  competences: string[];
  donsOrigine?: string[];
  lignages?: Record<string, string[]>;
  vertus?: string[];
  recompenses?: string[];
  classes?: ClasseCreation[];
  origines?: OrigineCreation[];
  especes?: string[];
  competencesEspeces?: Record<string, string[]>;
  langues?: string[];
  cultures?: CultureCreation[];
  vocations?: { id: string; libelle: string; favoris: string[] }[];
}

export interface FichePersonnage {
  systemeJeu: SystemeJeu;
  niveau: number;
  creation?: ChoixCreation | null;
  creationValidee?: boolean;
  erreursCreation?: string[];
  valeursDerivees?: Record<string, number>;
  caracteristiques: Record<string, number>;
  competences: Record<string, number>;
}

export interface ClasseCreation {
  id: string; libelle: string; deVie: number; nombreCompetences: number; competences: string[]; sauvegardes: string[];
}
export interface OrigineCreation {
  id: string; libelle: string; caracteristiques: string[]; competences: string[]; don: string;
}
export interface CultureCreation {
  id: string; libelle: string; attributs: number[][]; competences: Record<string, number>;
  favoris: string[]; armes: string[]; particularites?: string[]; endurance: number; espoir: number; parade: number;
}
export interface ChoixCreation {
  identite: Record<string, string>;
  scoresBase: Record<string, number>;
  ajustements: Record<string, number>;
  rangs: Record<string, number>;
  selections: Record<string, string[]>;
}
