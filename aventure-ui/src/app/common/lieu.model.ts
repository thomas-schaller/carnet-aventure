import { BlocPresentation } from './univers.model';

export interface ResumeLieu {
  id: string;
  parentId: string | null;
  nom: string;
  type: string | null;
}

export interface SaisieLieu {
  parentId: string | null;
  nom: string;
  type: string | null;
  blocs: BlocPresentation[];
}

export interface Lieu extends ResumeLieu {
  universId: string;
  blocs: BlocPresentation[];
}
