export interface PassageNarratif {
  texteLibre?: boolean;
  texteRiche?: boolean;
  id: string;
  type: 'DIALOGUE' | 'DESCRIPTION';
  texte: string;
  personnageId?: string | null;
  /** Nom conservé au moment de la rédaction. */
  nom?: string | null;
  image?: string | null;
}
