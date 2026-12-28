import type { RollRequest } from '@thomas-schaller/dice-contracts';
import { ContexteDes } from '../des/contexte-des';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { QuillModule } from 'ngx-quill';
import { bornesDes } from '../common/bornes-des';
import { GenerateurMotsStore } from '../common/generateur-mots.store';
import { MotsOracle } from '../common/mots-oracle';
import { MaitriseScene } from '../common/scene.model';
import { AventureService } from '../aventures/aventure.service';
import { AventureStore } from '../aventures/aventure.store';
import { ChoixAction, CommandeJournal, ContexteMots, ChoixTablesMots, TypeEntreeJournal, VueJournal } from '../common/journal.model';

@Component({
  selector: 'app-journal',
  imports: [DatePipe, FormsModule, QuillModule, MotsOracle],
  templateUrl: './journal.html',
  styles: [`
    :host { display: block; min-width: 0; }
    .champ { display: block; width: 100%; padding: .65rem .8rem; border: 1px solid var(--mat-sys-outline-variant);
      border-radius: .6rem; background: var(--mat-sys-surface-container-lowest); color: var(--mat-sys-on-surface); margin-top: .35rem; }
    textarea.champ { resize: vertical; }
    label { display: block; font-size: .9rem; }
    .bouton { border: 1px solid var(--mat-sys-outline); border-radius: .65rem; padding: .6rem 1rem; color: var(--mat-sys-on-secondary-container); }
    .bouton:hover { background: var(--mat-sys-secondary-container); }
    .bouton:disabled { opacity: .45; cursor: not-allowed; }
    .principal { background: var(--mat-sys-primary); color: var(--mat-sys-on-primary); }
    .actif { background: var(--mat-sys-secondary-container); border-color: var(--mat-sys-primary); }
    .case { display: flex; align-items: center; gap: .5rem; }
    quill-editor { display: block; background: var(--mat-sys-surface-container-lowest); color: var(--mat-sys-on-surface); }
  `],
})
export class Journal {
  private service = inject(AventureService);
  readonly contexteDes = inject(ContexteDes);
  readonly actionPreparee = computed(() => this.contexteDes.action()?.aventure === this.id);
  private configurationMots = inject(GenerateurMotsStore);
  readonly store = inject(AventureStore);
  private destroyRef = inject(DestroyRef);
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  journal = signal<VueJournal | null>(null);
  chargement = signal(false);
  saving = signal(false);
  erreur = signal('');
  onglet = signal<TypeEntreeJournal>('NOTE');
  archive = signal<number | null>(null);
  apercu = signal(false);
  titreScene = '';
  resumeScene = '';
  maitrise: MaitriseScene | null = null;
  motsGeneres = computed<Partial<Record<ContexteMots, string>>>(() => Object.fromEntries(
    (this.journal()?.entrees ?? []).filter(e => e.type === 'MOTS' && e.numeroScene === this.journal()?.numeroScene)
      .map(e => [e.donnees['contexte'], e.contenu])));
  chaosApres = () => this.maitrise && this.journal() ? Math.max(1, Math.min(9, this.journal()!.chaos + (this.maitrise === 'MAITRISEE' ? -1 : 1))) : null;
  readonly bornesDes = bornesDes;
  note = ''; question = ''; probabilite = 'EVEN';
  typeTest: 'CARACTERISTIQUE' | 'COMPETENCE' | 'SAUVEGARDE' = 'CARACTERISTIQUE';
  personnageId = ''; action = ''; resolution = false; formuleAction = ''; scenePrevue = '';
  choix: ChoixAction = { caracteristique: '', competence: '', seuil: 15, mode: 'NORMAL',
    modificateur: 0, desBonus: 0, fatigue: false, melancolique: false };
  readonly outils: { type: TypeEntreeJournal; label: string }[] = [
    { type: 'NOTE', label: 'Écrire un événement' }, { type: 'ORACLE', label: 'Question à l’oracle' },
    { type: 'MOTS', label: 'Mots de l’oracle' },
    { type: 'ACTION_PJ', label: 'Action d’un personnage' },
  ];
  readonly probabilites = [ ['IMPOSSIBLE', 'Impossible'], ['VERY_UNLIKELY', 'Très improbable'], ['UNLIKELY', 'Improbable'],
    ['EVEN', 'Une chance sur deux'], ['LIKELY', 'Probable'], ['VERY_LIKELY', 'Très probable'], ['CERTAIN', 'Certain'] ];
  readonly libelles: Record<TypeEntreeJournal, string> = { NOTE: 'Événement', ORACLE: 'Oracle', DES: 'Dés',
    ACTION_PJ: 'Action de personnage', EVENEMENT_ALEATOIRE: 'Événement aléatoire', TEST_SCENE: 'Test de scène', CREATION_SCENE: 'Création de scène', MOTS: 'Mots de l’oracle' };
  personnages = computed(() => (this.store.selectedAventure()?.personnages ?? []).filter(p => !!p.id));
  personnage = computed(() => this.personnages().find(p => p.id === this.selectionJoueur()));
  private selectionJoueur = signal('');
  anneau = computed(() => this.personnage()?.fiche?.systemeJeu === 'ANNEAU_UNIQUE_V2');
  caracteristiques = computed(() => Object.keys(this.personnage()?.fiche?.caracteristiques ?? {}));
  competences = computed(() => Object.keys(this.personnage()?.fiche?.competences ?? {}).filter(c =>
    !this.anneau() || !['ARCS', 'EPEES', 'HACHES', 'LANCES'].includes(c)));
  ficheFinalisee = computed(() => !!this.personnage()?.fiche && this.personnage()?.fiche?.creationValidee !== false);
  scenesArchivees = computed(() => [...new Set((this.journal()?.entrees ?? [])
    .map(e => e.numeroScene).filter(n => n !== this.journal()?.numeroScene))].sort((a, b) => b - a));
  entreesAffichees = computed(() => (this.journal()?.entrees ?? []).filter(e => e.numeroScene === (this.archive() ?? this.journal()?.numeroScene)));
  testEffectue = computed(() => (this.journal()?.entrees ?? []).some(e => e.numeroScene === this.journal()?.numeroScene && e.type === 'TEST_SCENE'));
  private tentative: { empreinte: string; id: string } | null = null;

  constructor() {
    this.destroyRef.onDestroy(this.contexteDes.ouvrir(this));
    this.store.select(this.id);
    this.charger();
  }

  charger() {
    if (this.saving() || this.actionPreparee()) return;
    this.chargement.set(true); this.erreur.set('');
    this.service.getJournal(this.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: vue => { this.journal.set(vue); this.chargement.set(false); },
      error: () => { this.erreur.set('Impossible de charger le journal. Vous pouvez réessayer.'); this.chargement.set(false); },
    });
  }
  choisirPersonnage() {
    this.selectionJoueur.set(this.personnageId);
    this.choix = { caracteristique: this.caracteristiques()[0] ?? '', competence: '', seuil: 15,
      mode: 'NORMAL', modificateur: 0, desBonus: 0, fatigue: false, melancolique: false };
    this.ajusterSeuil();
    this.choisirTypeTest(this.anneau() ? 'COMPETENCE' : 'CARACTERISTIQUE');
  }
  choisirTypeTest(type: typeof this.typeTest) {
    this.typeTest = type;
    this.choix.sauvegarde = type === 'SAUVEGARDE';
    if (type === 'COMPETENCE') this.choisirCompetence(this.competences()[0] ?? '');
    else this.choisirCaracteristique(this.caracteristiques()[0] ?? '');
  }
  choisirCaracteristique(valeur: string) {
    this.choix.caracteristique = valeur;
    if (valeur) this.choix.competence = '';
    this.ajusterSeuil();
  }
  choisirCompetence(valeur: string) {
    this.choix.competence = valeur;
    if (valeur) this.choix.caracteristique = '';
    if (this.anneau() && valeur) {
      const groupes: Record<string, string[]> = {
        CORPS: ['PRESENCE', 'ATHLETISME', 'VIGILANCE', 'CHASSE', 'CHANT', 'ARTISANAT'],
        COEUR: ['INSPIRATION', 'VOYAGE', 'INTUITION', 'SOINS', 'COURTOISIE', 'ART_DE_LA_GUERRE'],
        ESPRIT: ['PERSUASION', 'DISCRETION', 'INSPECTION', 'EXPLORATION', 'ENIGMES', 'CONNAISSANCES'],
      };
      const attribut = Object.keys(groupes).find(c => groupes[c].includes(valeur));
      const fiche = this.personnage()?.fiche;
      if (attribut && fiche?.caracteristiques[attribut] !== undefined)
        this.choix.seuil = fiche.valeursDerivees?.['SR_' + attribut] ?? 20 - fiche.caracteristiques[attribut];
      this.choix.mode = fiche?.valeursDerivees?.['FAVORI_' + valeur] ? 'FAVORABLE' : 'NORMAL';
    }
  }
  ajusterSeuil() {
    if (!this.anneau() || !this.choix.caracteristique) return;
    const fiche = this.personnage()?.fiche;
    this.choix.seuil = fiche?.valeursDerivees?.['SR_' + this.choix.caracteristique]
      ?? (20 - (fiche?.caracteristiques[this.choix.caracteristique] ?? 4));
  }
  libelle(nom: string) { return nom.replaceAll('_', ' ').toLocaleLowerCase('fr-FR'); }

  enregistrer(type: TypeEntreeJournal) {
    if (this.actionPreparee() || this.archive() !== null) return;
    const base: Partial<CommandeJournal> = { type };
    if (type === 'NOTE') base.contenu = this.note;
    if (type === 'ORACLE') { base.contenu = this.question; base.probabilite = this.probabilite; }
    if (type === 'TEST_SCENE') base.contenu = this.scenePrevue;
    if (type === 'ACTION_PJ') Object.assign(base, { contenu: this.action, personnageId: this.personnageId,
      resolution: this.resolution, formule: this.resolution ? undefined : this.formuleAction,
      choix: this.resolution ? { ...this.choix } : undefined });
    const commande = base as Omit<CommandeJournal, 'id' | 'numeroScene'>;
    if (type === 'ACTION_PJ' && this.resolution && this.personnage()?.estJoueur) {
      this.preparerJet(commande);
      return;
    }
    this.envoyer(commande);
  }

  private preparerJet(commande: Omit<CommandeJournal, 'id' | 'numeroScene'>) {
    const vue = this.journal();
    const fiche = this.personnage()?.fiche;
    const choix = commande.choix;
    if (!vue || !this.testEffectue() || this.apercu() || this.saving() || this.chargement() || !fiche ||
        !this.ficheFinalisee() || !choix || !commande.contenu?.trim()) return;
    if (!Number.isInteger(choix.seuil) || choix.seuil < 1 || choix.seuil > 1000 ||
        !Number.isInteger(choix.modificateur) || Math.abs(choix.modificateur) > 1000 ||
        !Number.isInteger(choix.desBonus) || Math.abs(choix.desBonus) > 6) {
      this.erreur.set('Vérifiez les paramètres du test.'); return;
    }
    const nombreDestin = choix.mode === 'NORMAL' ? 1 : 2;
    let request: RollRequest;
    if (this.anneau()) {
      const rang = fiche.competences[choix.competence];
      if (!Number.isInteger(rang) || rang < 0 || rang > 6) { this.erreur.set('Choisissez une compétence.'); return; }
      const nombre = Math.max(0, rang + choix.desBonus);
      request = { groups: [{ faces: 12, quantity: nombreDestin, modifier: 0 },
        ...(nombre ? [{ faces: 6 as const, quantity: nombre, modifier: 0 }] : [])] };
    } else {
      const valeur = choix.sauvegarde ? fiche.valeursDerivees?.['JS_' + choix.caracteristique]
        : choix.competence ? fiche.competences[choix.competence] : fiche.caracteristiques[choix.caracteristique];
      if (!Number.isInteger(valeur)) { this.erreur.set('Choisissez un test disponible sur la fiche.'); return; }
      request = { groups: [{ faces: 20, quantity: nombreDestin, modifier: 0 }] };
    }
    const id = crypto.randomUUID();
    this.erreur.set('');
    this.contexteDes.preparerAction({
      id, aventure: this.id, numeroScene: vue.numeroScene, request, enCours: this.saving,
      libelle: this.personnage()!.name + ' — ' + this.libelle(choix.competence || choix.caracteristique),
      enregistrer: resultat => {
        if (this.journal()?.numeroScene !== vue.numeroScene || this.archive() !== null) return;
        this.envoyer({ ...commande, desJoueur: resultat.groups.map(g => ({ faces: g.faces, valeurs: [...g.values] })) }, id);
      },
    });
  }
  private identifiant(empreinte: string) {
    if (this.tentative?.empreinte !== empreinte) this.tentative = { empreinte, id: crypto.randomUUID() };
    return this.tentative!.id;
  }
  private envoyer(commande: Omit<CommandeJournal, 'id' | 'numeroScene'>, preparationId?: string) {
    const vue = this.journal();
    const mots = commande.type === 'MOTS';
    if (!vue || this.saving() || this.chargement() || this.archive() !== null || (this.apercu() && !mots) ||
        (this.actionPreparee() && !preparationId)) return;
    if (commande.type === 'TEST_SCENE' ? this.testEffectue()
        : !this.testEffectue() && !(mots && commande.contexteMots === 'INITIALISATION')) return;
    const corps = { ...commande, numeroScene: vue.numeroScene };
    const id = preparationId ?? this.identifiant(JSON.stringify(corps));
    this.saving.set(true); this.erreur.set('');
    this.service.ajouterJournal(this.id, { ...corps, id }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resultat => {
        this.journal.set(resultat); this.saving.set(false); this.tentative = null;
        if (commande.type === 'NOTE') this.note = '';
        if (commande.type === 'ORACLE') this.question = '';
        if (commande.type === 'ACTION_PJ') this.action = '';
        if (preparationId) this.contexteDes.terminerAction(preparationId);
        if (mots && commande.contexteMots) {
          const entree = resultat.entrees.find(e => e.id === id);
          if (entree) {
            if (commande.contexteMots === 'CREATION_SCENE') {
              const texte = entree.contenu.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
              this.resumeScene = (this.resumeScene ?? '') + '<p>' + texte + '</p>';
            }
          }
        }
      },
      error: error => {
        if (mots && error.status >= 500) this.configurationMots.signalerIndisponibilite('Générateur indisponible. Testez la connexion pour actualiser les tables.');
        this.echec(error);
      },
    });
  }
  genererMots(tables: ChoixTablesMots, contexte: ContexteMots) {
    this.envoyer({ type: 'MOTS', ...tables, contexteMots: contexte });
  }
  preparerScene() {
    if (!this.journal() || this.saving() || this.actionPreparee() || !this.testEffectue() || this.archive() !== null) return;
    this.maitrise = null;
    this.titreScene = 'Scène ' + this.journal()!.numeroScene;
    this.resumeScene = this.journal()!.resume;
    this.apercu.set(true); this.erreur.set('');
  }
  creerScene() {
    const vue = this.journal();
    if (!vue || this.saving() || this.actionPreparee() || this.archive() !== null || !this.testEffectue() || !this.titreScene.trim() || !this.maitrise) return;
    const corps = { numeroScene: vue.numeroScene, titre: this.titreScene.trim(), description: this.resumeScene ?? '', maitrise: this.maitrise };
    const id = this.identifiant('scene:' + JSON.stringify(corps));
    this.saving.set(true); this.erreur.set('');
    this.service.creerSceneJournal(this.id, { ...corps, id }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resultat => {
        this.journal.set(resultat); this.saving.set(false); this.apercu.set(false); this.tentative = null;
        this.scenePrevue = ''; this.maitrise = null; this.archive.set(null); this.store.loadAll();
      },
      error: error => this.echec(error),
    });
  }
  private echec(error: HttpErrorResponse) {
    this.saving.set(false);
    this.erreur.set(typeof error.error === 'string' ? error.error : 'Enregistrement impossible. Vos saisies sont conservées ; réessayez ou rechargez le journal.');
  }
}
