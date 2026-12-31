export interface BlocPresentation {
  id: string;
  type: 'TEXTE' | 'IMAGE';
  texte: string;
  image?: string | null;
}

export interface Univers {
  id: string;
  nom: string;
  description: string;
  archive: boolean;
  presentation?: BlocPresentation[];
}
