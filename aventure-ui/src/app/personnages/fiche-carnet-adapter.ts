import { Observable, defer, concatMap, map, of, tap } from 'rxjs';
import {
  Action, Creation, Lien, PersonnageApiPort, TirageCaracteristiquesPort,
} from '@thomas-schaller/personnage-core';
import { DesApi } from '../common/des-api';
import { GestionPersonnageApi } from './gestion-personnage-api';

interface ContexteFiche {
  aventure: string;
  personnage: string;
  reference: string | null;
}

/** Adaptateur hôte, une instance par fiche ouverte. Aucun appel direct au service externe. */
export class FicheCarnetAdapter implements PersonnageApiPort, TirageCaracteristiquesPort {
  private referenceRattachee: string | null = null;
  private creationEnAttente: Creation | null = null;
  aRattache = false;

  constructor(
    private readonly api: GestionPersonnageApi,
    private readonly des: DesApi,
    private readonly contexte: () => ContexteFiche,
  ) {}

  appeler<T>(lien: Lien, body?: unknown): Observable<T> {
    return defer(() => {
      const contexte = this.contexte();
      const reference = this.referenceRattachee ?? contexte.reference;
      // Le lien hypermédia de création est une Action portant son identifiant.
      if ((lien as Partial<Action>).id === 'create' && lien.method === 'POST' && !reference) {
        const creation = this.creationEnAttente
          ? of(this.creationEnAttente)
          : this.api.appeler<Creation>(lien, body, contexte).pipe(
              tap(c => {
                if (!c?.id) throw new Error('Identifiant de création absent.');
                this.creationEnAttente = c;
              }),
            );
        return creation.pipe(
          concatMap(c => this.rattacher(contexte, c.id).pipe(map(() => c as unknown as T))),
        );
      }

      // La bibliothèque ouvre une création existante par GET. Le carnet doit
      // d'abord rattacher cette référence afin de conserver l'URL de service et le système.
      const id = lien.method === 'GET'
        ? /^\/api\/v1\/character-creations\/([^/?#]+)$/.exec(lien.href)?.[1]
        : undefined;
      if (id && !reference) {
        return this.rattacher(contexte, decodeURIComponent(id)).pipe(
          concatMap(() => this.api.appeler<T>(lien, body, contexte)),
        );
      }
      return this.api.appeler<T>(lien, body, contexte);
    });
  }

  private rattacher(contexte: ContexteFiche, id: string) {
    return this.api.rattacher(contexte.aventure, contexte.personnage, id).pipe(
      tap(() => {
        this.referenceRattachee = id;
        this.creationEnAttente = null;
        this.aRattache = true;
      }),
    );
  }

  tirerCaracteristiques(): Observable<number[][]> {
    return defer(() => {
      const contexte = this.contexte();
      return this.des.tirerCaracteristiques(contexte.aventure, contexte.personnage);
    });
  }
}
