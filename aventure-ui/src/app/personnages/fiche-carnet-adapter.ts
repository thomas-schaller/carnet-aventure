import { Observable, defer, concatMap, map, of, tap } from 'rxjs';
import {
  Action, Creation, Lien, PersonnageApiPort, TirageCaracteristiquesPort,
} from '@thomas-schaller/personnage-core';
import { DesApi } from '../common/des-api';
import { GestionPersonnageApi } from './gestion-personnage-api';

interface ContexteFiche {
  aventure: string;
  personnage: string | null;
  nom?: string;
  reference: string | null;
}

/** Adaptateur hôte, une instance par fiche ouverte. Aucun appel direct au service externe. */
export class FicheCarnetAdapter implements PersonnageApiPort, TirageCaracteristiquesPort {
  private personnageRattache: string | null = null;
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
          : this.api.appeler<Creation>(lien, body, this.contexteApi(contexte)).pipe(
              tap(c => {
                if (!c?.id) throw new Error('Identifiant de création absent.');
                this.creationEnAttente = c;
              }),
            );
        return creation.pipe(
          concatMap(c => this.rattacher(contexte, c.id, c.name).pipe(map(() => c as unknown as T))),
        );
      }

      // La bibliothèque ouvre une création existante par GET. Le carnet doit
      // d'abord rattacher cette référence afin de conserver l'URL de service et le système.
      const id = lien.method === 'GET'
        ? /^\/api\/v1\/character-creations\/([^/?#]+)$/.exec(lien.href)?.[1]
        : undefined;
      if (id && !reference) {
        if (!contexte.personnage && !this.personnageRattache) {
          return this.api.appeler<Creation>(lien, body, this.contexteApi(contexte)).pipe(
            concatMap(c => this.rattacher(contexte, c.id, c.name).pipe(map(() => c as unknown as T))),
          );
        }
        return this.rattacher(contexte, decodeURIComponent(id)).pipe(
          concatMap(() => this.api.appeler<T>(lien, body, this.contexteApi(contexte))),
        );
      }
      return this.api.appeler<T>(lien, body, this.contexteApi(contexte));
    });
  }

  private contexteApi(contexte: ContexteFiche) {
    const personnage = this.personnageRattache ?? contexte.personnage;
    return personnage ? { aventure: contexte.aventure, personnage } : undefined;
  }

  private rattacher(contexte: ContexteFiche, id: string, nomFiche?: string) {
    const personnage = this.personnageRattache ?? contexte.personnage;
    const rattachement: Observable<unknown> = personnage
      ? this.api.rattacher(contexte.aventure, personnage, id)
      : this.api.creerJoueur(contexte.aventure, nomFiche?.trim() || contexte.nom || '', id).pipe(tap(joueur => {
          if (!joueur?.id) throw new Error('Identifiant du personnage absent.');
          this.personnageRattache = joueur.id;
        }));
    return rattachement.pipe(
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
      const personnage = this.contexteApi(contexte)?.personnage;
      if (!personnage) throw new Error('Créez la fiche avant de lancer les dés.');
      return this.des.tirerCaracteristiques(contexte.aventure, personnage);
    });
  }
}
