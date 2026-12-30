import { FichePersonnage } from './systeme-jeu.model';

export interface CadrageImage {
    zoom: number;
    x: number;
    y: number;
}

export interface Personnage {
    couleur?: string | null;
    id?: string;
    ponderation?: number;
    image?: string | null;
    imageCadrage?: CadrageImage | null;
    estJoueur?: boolean;
    fiche?: FichePersonnage | null;
    referenceFiche?: { id: string; systemeJeu: import('./systeme-jeu.model').SystemeJeu; urlService: string } | null;
    erreurFiche?: string | null;
    name: string,
    description: string,
    historique: string;
    inventaire: string[];
}