import { FichePersonnage } from './systeme-jeu.model';

export interface CadrageImage {
    zoom: number;
    x: number;
    y: number;
}

export interface Personnage {
    id?: string;
    ponderation?: number;
    image?: string | null;
    imageCadrage?: CadrageImage | null;
    estJoueur?: boolean;
    fiche?: FichePersonnage | null;
    name: string,
    description: string,
    historique: string;
    inventaire: string[];
}