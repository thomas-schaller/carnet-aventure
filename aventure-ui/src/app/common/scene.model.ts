import { PassageNarratif } from './passage-narratif.model';

export type MaitriseScene = 'MAITRISEE' | 'HORS_CONTROLE';

export interface Scene {
    passages?: PassageNarratif[];
    id?: string;
    maitrise?: MaitriseScene | null;
    chaosAvant?: number | null;
    chaosApres?: number | null;
    titre: string;
    description: string;
    numeroScene: number;
}
