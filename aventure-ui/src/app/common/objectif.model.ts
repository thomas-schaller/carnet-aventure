export type StatutIntrigue = 'ACTIVE' | 'RESOLVED' | 'FAILED';

export const LIBELLES_STATUTS_INTRIGUE: Record<StatutIntrigue, string> = {
    ACTIVE: 'Active',
    RESOLVED: 'Résolue',
    FAILED: 'Échouée',
};

export interface Objectif {
    id?: string;
    ponderation?: number;
    description: string;
    statut: StatutIntrigue;
}
