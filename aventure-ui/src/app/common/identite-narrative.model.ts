import { BlocPresentation } from './univers.model';

export interface ResumeIdentiteNarrative {
  id: string;
  nom: string;
}

export interface SaisieIdentiteNarrative {
  nom: string;
  portrait: string | null;
  description: BlocPresentation[];
  biographie: BlocPresentation[];
}

export interface IdentiteNarrative extends ResumeIdentiteNarrative, SaisieIdentiteNarrative {
  universId: string;
}
