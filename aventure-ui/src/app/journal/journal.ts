import type { CatalogueTestsPersonnage, DemandeTestPersonnage } from '@thomas-schaller/personnage-core';
import { FormulaireTestPersonnage } from '@thomas-schaller/personnage-ui';
import { PassagesEditor } from '../narration/passages-editor';
import { PassageNarratif } from '../common/passage-narratif.model';
import { resumesJournal } from '../narration/resumes-journal';
import { PassageForm } from '../narration/passage-form';
import { PassageVue } from '../narration/passage-vue';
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
import { CommandeJournal, ContexteMots, ChoixTablesMots, TypeEntreeJournal, VueJournal } from '../common/journal.model';

@Component({
  selector: 'app-journal',
  imports: [DatePipe, FormsModule, QuillModule, MotsOracle, FormulaireTestPersonnage, PassageForm, PassageVue, PassagesEditor],
  templateUrl: './journal.html',
  styles: [`
        :host {
      display: block; min-width: 0;
      --personnage-text: var(--mat-sys-on-surface);
      --personnage-surface: var(--mat-sys-surface-container-low);
      --personnage-subtle: var(--mat-sys-surface-container);
      --personnage-border: var(--mat-sys-outline-variant);
      --personnage-muted: var(--mat-sys-on-surface-variant);
      --personnage-primary: var(--mat-sys-primary);
      --personnage-selected: var(--mat-sys-secondary-container);
      --personnage-selected-text: var(--mat-sys-on-secondary-container);
      --personnage-error: var(--mat-sys-error);
      --personnage-error-bg: var(--mat-sys-error-container);
    }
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
  recitScene: PassageNarratif[] = [];
  raisonCreation(): string {
    if (this.saving()) return "Enregistrement en cours…";
    if (this.actionPreparee()) return "Terminez ou annulez le lancer de dés préparé.";
    if (!this.titreScene.trim()) return "Renseignez le titre de la scène.";
    if (!this.maitrise) return "Choisissez le degré de maîtrise par les PJ ci-dessus pour créer la scène.";
    if (this.recitScene.some(p => !p.texte.trim())) return "Un passage du récit est vide : complétez-le ou retirez-le.";
    return "";
  }
  titreScene = '';
  resumeScene = '';
  maitrise: MaitriseScene | null = null;
  motsGeneres = computed<Partial<Record<ContexteMots, string>>>(() => Object.fromEntries(
    (this.journal()?.entrees ?? []).filter(e => e.type === 'MOTS' && e.numeroScene === this.journal()?.numeroScene)
      .map(e => [e.donnees['contexte'], e.contenu])));
  chaosApres = () => this.maitrise && this.journal() ? Math.max(1, Math.min(9, this.journal()!.chaos + (this.maitrise === 'MAITRISEE' ? -1 : 1))) : null;
  readonly bornesDes = bornesDes;
  versionNarration = signal(0);
  passagesScene = computed(() => (this.journal()?.entrees ?? []).filter(e => e.numeroScene === this.journal()?.numeroScene && e.passage).map(e => e.passage!));
  note = ''; question = ''; probabilite = 'EVEN';
  personnageId = ''; action = ''; resolution = false; formuleAction = ''; scenePrevue = '';
  catalogue = signal<CatalogueTestsPersonnage | null>(null);
  catalogueEnCours = signal(false);
  catalogueErreur = signal(false);
  testSelectionne = signal('');
  definition = computed(() => this.catalogue()?.tests.find(t => t.id === this.testSelectionne()));
  readonly outils: { type: TypeEntreeJournal; label: string }[] = [
    { type: 'NOTE', label: 'Écrire un événement' }, { type: 'ORACLE', label: 'Question à l’oracle' },
    { type: 'MOTS', label: 'Mots de l’oracle' },
    { type: 'DIALOGUE', label: 'Dialogue ou description' },
    { type: 'ACTION_PJ', label: 'Action d’un personnage' },
  ];
  readonly probabilites = [ ['IMPOSSIBLE', 'Impossible'], ['VERY_UNLIKELY', 'Très improbable'], ['UNLIKELY', 'Improbable'],
    ['EVEN', 'Une chance sur deux'], ['LIKELY', 'Probable'], ['VERY_LIKELY', 'Très probable'], ['CERTAIN', 'Certain'] ];
  readonly libelles: Record<TypeEntreeJournal, string> = { DIALOGUE: 'Dialogue', DESCRIPTION: 'Description', NOTE: 'Événement', ORACLE: 'Oracle', DES: 'Dés',
    ACTION_PJ: 'Action de personnage', EVENEMENT_ALEATOIRE: 'Événement aléatoire', TEST_SCENE: 'Test de scène', CREATION_SCENE: 'Création de scène', MOTS: 'Mots de l’oracle' };
  personnages = computed(() => (this.store.selectedAventure()?.personnages ?? []).filter(p => !!p.id));
  personnage = computed(() => this.personnages().find(p => p.id === this.selectionJoueur()));
  private selectionJoueur = signal('');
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
    this.catalogue.set(null);
    this.testSelectionne.set('');
    if (this.resolution) this.chargerCatalogue();
  }

  choisirResolution(resolution: boolean) {
    this.resolution = resolution;
    if (resolution) this.chargerCatalogue();
  }

  chargerCatalogue() {
    const personnage = this.personnage();
    this.catalogue.set(null);
    this.testSelectionne.set('');
    this.catalogueErreur.set(false);
    this.catalogueEnCours.set(false);
    if (!personnage?.referenceFiche || !personnage.id) return;
    this.catalogueEnCours.set(true); this.erreur.set('');
    this.service.catalogueTests(this.id, personnage.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: catalogue => {
        if (this.personnageId !== personnage.id) return;
        this.catalogue.set(catalogue);
        this.testSelectionne.set(catalogue.tests[0]?.id ?? '');
        this.catalogueEnCours.set(false);
      },
      error: () => {
        if (this.personnageId !== personnage.id) return;
        this.catalogueEnCours.set(false);
        this.catalogueErreur.set(true);
      },
    });
  }

  enregistrer(type: TypeEntreeJournal) {
    if (this.actionPreparee() || this.archive() !== null) return;
    const base: Partial<CommandeJournal> = { type };
    if (type === 'NOTE') base.contenu = this.note;
    if (type === 'ORACLE') { base.contenu = this.question; base.probabilite = this.probabilite; }
    if (type === 'TEST_SCENE') base.contenu = this.scenePrevue;
    if (type === 'ACTION_PJ') {
      if (this.resolution) return;
      Object.assign(base, { contenu: this.action, personnageId: this.personnageId,
        resolution: false, formule: this.formuleAction });
    }
    this.envoyer(base as Omit<CommandeJournal, 'id' | 'numeroScene'>);
  }

  enregistrerPassage(passage: import('../common/passage-narratif.model').PassageNarratif) {
    this.envoyer({ type: passage.type, passage });
  }

  preparerJet(demande: DemandeTestPersonnage) {
    const vue = this.journal();
    const personnage = this.personnage();
    const definition = this.definition();
    if (!vue || !this.testEffectue() || this.apercu() || this.saving() || this.chargement() ||
        this.actionPreparee() || this.archive() !== null || !personnage?.id || !personnage.referenceFiche ||
        !definition || definition.id !== demande.test || !this.action.trim()) return;
    const commande: Omit<CommandeJournal, 'id' | 'numeroScene'> = {
      type: 'ACTION_PJ', contenu: this.action, personnageId: personnage.id, resolution: true,
      choix: demande, ficheId: personnage.referenceFiche.id,
    };
    this.saving.set(true); this.erreur.set('');
    this.service.preparerTest(this.id, personnage.id, demande).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: preparation => {
        this.saving.set(false);
        if (preparation.version !== demande.version || preparation.test !== demande.test) {
          this.renouvelerCatalogue(); return;
        }
        const id = crypto.randomUUID();
        this.contexteDes.preparerAction({
          id, aventure: this.id, numeroScene: vue.numeroScene,
          request: { groups: preparation.groupes.map(g => ({ ...g, modifier: 0 })) },
          enCours: this.saving, automatique: !personnage.estJoueur,
          libelle: personnage.name + ' — ' + definition.libelle,
          enregistrer: resultat => {
            if (this.journal()?.numeroScene !== vue.numeroScene || this.archive() !== null) return;
            this.envoyer({ ...commande, desTest: resultat.groups.map(g => [...g.values]) }, id);
          },
        });
      },
      error: error => {
        if (error.status === 409) {
          this.saving.set(false);
          this.renouvelerCatalogue();
        } else {
          this.echec(error);
        }
      },
    });
  }

  private renouvelerCatalogue() {
    this.chargerCatalogue();
    this.erreur.set('Le catalogue a changé. Vérifiez les paramètres du test avant de préparer un nouveau lancer.');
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
    // Le serveur fixe l’identité du passage et son nom ; ces champs ne créent pas une nouvelle tentative.
    const empreinte = commande.passage
      ? { ...corps, passage: { ...commande.passage, id: null, nom: null } }
      : corps;
    const id = preparationId ?? this.identifiant(JSON.stringify(empreinte));
    this.saving.set(true); this.erreur.set('');
    this.service.ajouterJournal(this.id, { ...corps, id }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: resultat => {
        this.journal.set(resultat); this.saving.set(false); this.tentative = null;
        if (commande.type === 'NOTE') this.note = '';
        if (commande.passage) this.versionNarration.update(v => v + 1);
        if (commande.type === 'ORACLE') this.question = '';
        if (commande.type === 'ACTION_PJ') this.action = '';
        if (preparationId) this.contexteDes.terminerAction(preparationId);
        if (mots && commande.contexteMots) {
          const entree = resultat.entrees.find(e => e.id === id);
          if (entree) {
            if (commande.contexteMots === 'CREATION_SCENE') {
              const texte = entree.contenu.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
                .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
              if (this.recitScene.length) {
                const dernier = this.recitScene.at(-1)!;
                this.recitScene = dernier.texteLibre
                  ? this.recitScene.map((p, i) => i === this.recitScene.length - 1 ? { ...p, texte: p.texte + (p.texteRiche ? '<p>' + texte + '</p>' : '\n\n' + entree.contenu) } : p)
                  : [...this.recitScene, { id: entree.id, type: 'DESCRIPTION', texteLibre: true, texte: entree.contenu }];
              } else {
                this.resumeScene = (this.resumeScene ?? '') + '<p>' + texte + '</p>';
              }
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
    const entrees = this.journal()!.entrees.filter(e => e.numeroScene === this.journal()!.numeroScene);
    this.recitScene = entrees.some(e => e.passage) ? resumesJournal(entrees) : [];
    this.resumeScene = this.recitScene.length ? '' : this.journal()!.resume;
    this.apercu.set(true); this.erreur.set('');
  }
  creerScene() {
    const vue = this.journal();
    if (!vue || this.saving() || this.actionPreparee() || this.archive() !== null || !this.testEffectue() || !this.titreScene.trim() || !this.maitrise) return;
    const corps = { numeroScene: vue.numeroScene, titre: this.titreScene.trim(), description: this.resumeScene ?? '', maitrise: this.maitrise, passages: this.recitScene };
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

