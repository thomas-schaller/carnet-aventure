import { Communaute } from './communaute.model';
import { Objectif } from "./objectif.model";
import { Personnage } from "./personnage.model";
import { Scene } from "./scene.model";

import { SystemeJeu } from './systeme-jeu.model';

export interface Aventure {
    chaosFactor?: number;
    systemeJeu?: SystemeJeu | null;
    universId?: string | null;
    id: string,
    titre: string,
    notes: string ,
    scenes?: Scene[] ,
    objectifs?: Objectif[]  ,
    communautes?: Communaute[];
    personnages?: Personnage[] 

}