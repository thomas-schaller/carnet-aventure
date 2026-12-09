import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { KeyValuePipe } from '@angular/common';
import { Personnage } from '../common/personnage.model';
import { ChoixCreation, DefinitionSysteme, FichePersonnage } from '../common/systeme-jeu.model';
import { AventureService } from '../aventures/aventure.service';

@Component({
  selector: 'app-personnage-fiche',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatSelectModule, KeyValuePipe],
  templateUrl: './personnage-fiche.html',
})
export class PersonnageFiche {
  aventureId = input.required<string>();
  personnage = input.required<Personnage>();
  definition = input.required<DefinitionSysteme>();
  saved = output<void>();
  cancelled = output<void>();
  private service = inject(AventureService);
  saving = signal(false);
  checking = signal(false);
  error = signal('');
  apercu = signal<FichePersonnage | null>(null);
  etape = signal(0);
  titres = ['Origine du personnage', 'Caractéristiques et compétences', 'Choix complémentaires et vérification'];
  armes = ['ARCS', 'EPEES', 'HACHES', 'LANCES'];
  identite = new FormRecord<FormControl<string>>({});
  selections = new FormRecord<FormControl<string[]>>({});
  scoresBase = new FormRecord<FormControl<number | null>>({});
  ajustements = new FormRecord<FormControl<number | null>>({});
  rangs = new FormRecord<FormControl<number | null>>({});
  form = new FormGroup({ identite: this.identite, selections: this.selections,
    scoresBase: this.scoresBase, ajustements: this.ajustements, rangs: this.rangs });
  private changements = toSignal(this.form.valueChanges);
  dnd = computed(() => this.definition().id === 'DND_5E_2024');
  classe = computed(() => { this.changements(); return this.definition().classes?.find(c => c.id === this.identite.controls['classe']?.value); });
  origine = computed(() => { this.changements(); return this.definition().origines?.find(c => c.id === this.identite.controls['origine']?.value); });
  culture = computed(() => { this.changements(); return this.definition().cultures?.find(c => c.id === this.identite.controls['culture']?.value); });
  vocation = computed(() => { this.changements(); return this.definition().vocations?.find(c => c.id === this.identite.controls['vocation']?.value); });

  repartitionCulture = new FormControl<number | null>(null);
  competencesHistorique = computed(() => this.origine()?.competences ?? []);
  competencesClasseDisponibles = computed(() => (this.classe()?.competences ?? [])
    .filter(nom => !this.competencesHistorique().includes(nom)));
  competencesEspeceDisponibles = computed(() => {
    this.changements();
    const acquises = [...this.competencesHistorique(), ...this.selection('competencesClasse')];
    return (this.definition().competencesEspeces?.[this.identite.controls['espece']?.value] ?? [])
      .filter(nom => !acquises.includes(nom));
  });
  maitrisesAvantDon = computed(() => [...this.competencesHistorique(), ...this.selection('competencesClasse'), ...this.selection('competencesEspece')]);
  competencesDonDisponibles = computed(() => this.definition().competences.filter(nom => !this.maitrisesAvantDon().includes(nom)));
  maitrisesAcquises = computed(() => this.definition().competences
    .filter(nom => [...this.maitrisesAvantDon(), ...this.selection('competencesDon')].includes(nom)));
  nombreMaitrisesDon = computed(() => {
    this.changements();
    return (this.origine()?.don === 'Doué' ? 3 : 0)
      + (this.identite.controls['espece']?.value === 'HUMAIN' && this.identite.controls['donHumain']?.value === 'Doué' ? 3 : 0);
  });
  maximumCompetencesDon = computed(() => {
    this.changements();
    return Math.max(0, this.nombreMaitrisesDon() - (this.identite.controls['outilsDon']?.value ?? '').split('\n').filter(n => n.trim()).length);
  });
  armesCompletes = computed(() => {
    this.changements();
    const principale = this.identite.controls['armePrincipale']?.value;
    const secondaire = this.identite.controls['armeSecondaire']?.value;
    return !!principale && !!secondaire && principale !== secondaire && !!this.culture()?.armes.includes(principale) && this.armes.includes(secondaire);
  });
  rangsDeBase = computed(() => {
    this.changements();
    const valeurs = { ...(this.culture()?.competences ?? {}) };
    for (const nom of this.armes) valeurs[nom] = 0;
    if (this.armesCompletes()) {
      valeurs[this.identite.controls['armePrincipale'].value] = 2;
      valeurs[this.identite.controls['armeSecondaire'].value] = 1;
    }
    return valeurs;
  });
  pointsDepenses = computed(() => {
    this.changements();
    return this.definition().competences.reduce((somme, nom) => somme + this.coutRang(nom, this.rangs.controls[nom]?.value ?? this.rangDeBase(nom)), 0);
  });
  pointsRestants = computed(() => 10 - this.pointsDepenses());

  selection(cle: string) { this.changements(); return this.selections.controls[cle]?.value ?? []; }

  selectionPleine(cle: string, nom: string, maximum: number) {
    const choix = this.selection(cle);
    return !choix.includes(nom) && choix.length >= maximum;
  }

  nettoyerCompetences() {
    const conserver = (cle: string, possibles: string[], maximum: number) => {
      const controle = this.selections.controls[cle];
      if (!controle) return;
      const choix = controle.value.filter(n => possibles.includes(n)).slice(0, maximum);
      if (JSON.stringify(choix) !== JSON.stringify(controle.value)) controle.setValue(choix);
    };
    conserver('competencesClasse', this.competencesClasseDisponibles(), this.classe()?.nombreCompetences ?? 0);
    conserver('competencesEspece', this.competencesEspeceDisponibles(), 1);
    conserver('competencesDon', this.competencesDonDisponibles(), this.maximumCompetencesDon());
    conserver('expertises', this.maitrisesAcquises(), this.classe()?.id === 'ROUBLARD' ? 2 : 0);
  }

  choisirOrigine() { this.nettoyerCompetences(); }

  bonusCultureRestant = computed(() => {
    this.changements();
    return 1 - Object.values(this.ajustements.getRawValue()).reduce<number>((somme, valeur) => somme + (valeur ?? 0), 0);
  });

  corrigerAjustementCulture(nom: string) {
    if (this.dnd()) return;
    const controle = this.ajustements.controls[nom];
    const autres = Object.entries(this.ajustements.getRawValue()).reduce((somme, [cle, valeur]) => somme + (cle === nom ? 0 : (valeur ?? 0)), 0);
    const valeur = Math.max(0, Math.min(1 - autres, Math.trunc(controle.value ?? 0)));
    if (controle.value !== valeur) controle.setValue(valeur);
  }

  rangDeBase(nom: string) { return this.rangsDeBase()[nom] ?? 0; }

  coutRang(nom: string, rang: number) {
    const base = this.rangDeBase(nom);
    let cout = 0;
    for (let prochain = base + 1; prochain <= Math.min(rang, this.armes.includes(nom) ? 3 : 4); prochain++) {
      cout += this.armes.includes(nom) ? 2 * prochain : prochain === 4 ? 5 : prochain;
    }
    return cout;
  }

  maximumRang(nom: string) {
    const courant = this.rangs.controls[nom]?.value ?? this.rangDeBase(nom);
    const disponible = 10 - this.pointsDepenses() + this.coutRang(nom, courant);
    let maximum = this.rangDeBase(nom);
    const plafond = this.armes.includes(nom) ? 3 : 4;
    while (maximum < plafond && this.coutRang(nom, maximum + 1) <= disponible) maximum++;
    return maximum;
  }

  coutProchainRang(nom: string) {
    const courant = this.rangs.controls[nom]?.value ?? this.rangDeBase(nom);
    if (courant >= (this.armes.includes(nom) ? 3 : 4)) return null;
    return this.coutRang(nom, courant + 1) - this.coutRang(nom, courant);
  }

  corrigerRang(nom: string) {
    const controle = this.rangs.controls[nom];
    if (!controle) return;
    const valeur = controle.value;
    const rang = Math.max(this.rangDeBase(nom), Math.min(this.maximumRang(nom),
      valeur !== null && Number.isFinite(valeur) ? Math.trunc(valeur) : this.rangDeBase(nom)));
    if (valeur !== rang) controle.setValue(rang);
  }

  changerRang(nom: string, variation: number) {
    this.rangs.controls[nom].setValue((this.rangs.controls[nom].value ?? this.rangDeBase(nom)) + variation);
    this.corrigerRang(nom);
  }

  constructor() {
    this.form.valueChanges.subscribe(() => this.apercu.set(null));
    effect(() => {
      const fiche = this.personnage().fiche;
      const definition = this.definition();
      untracked(() => {
        const creation = fiche?.creation;
        for (const nom of ['classe', 'espece', 'origine', 'culture', 'vocation', 'methode', 'equipement', 'aptitudes',
          'armePrincipale', 'armeSecondaire', 'ordre', 'attributProuesse', 'typeRecompense', 'outilsDon', 'sorts', 'outils', 'lignage', 'donHumain', 'vertu', 'recompense', 'age', 'particularite1', 'particularite2']) {
          this.identite.setControl(nom, new FormControl(creation?.identite[nom] ?? (nom === 'methode' ? 'STANDARD' : ''), { nonNullable: true }));
        }
        for (const nom of ['competencesClasse', 'competencesEspece', 'expertises', 'langues', 'armes', 'favoriCulture', 'favorisVocation', 'favorisVertu', 'competencesDon']) {
          this.selections.setControl(nom, new FormControl(creation?.selections[nom] ?? [], { nonNullable: true }));
        }
        this.identite.controls['armePrincipale'].setValue(creation?.selections['armes']?.[0] ?? '');
        this.identite.controls['armeSecondaire'].setValue(creation?.selections['armes']?.[1] ?? '');
        this.selections.controls['competencesDon'].setValue(creation?.selections['maitrisesDon']?.filter(n => !n.startsWith('OUTIL:')) ?? []);
        this.identite.controls['outilsDon'].setValue(creation?.selections['maitrisesDon']?.filter(n => n.startsWith('OUTIL:')).map(n => n.slice(6)).join('\n') ?? '');
        const particularites = creation?.selections['particularites'];
        this.identite.controls['particularite1'].setValue(particularites?.[0] ?? '');
        this.identite.controls['particularite2'].setValue(particularites?.[1] ?? '');
        for (const groupe of [this.scoresBase, this.ajustements, this.rangs]) {
          for (const nom of Object.keys(groupe.controls)) groupe.removeControl(nom);
        }
        for (const nom of definition.caracteristiques) {
          this.scoresBase.addControl(nom, new FormControl<number | null>(creation?.scoresBase[nom] ?? null));
          this.ajustements.addControl(nom, new FormControl<number | null>(creation?.ajustements[nom] ?? 0));
          this.identite.setControl('des_' + nom, new FormControl(creation?.selections['des_' + nom]?.join(', ') ?? '', { nonNullable: true }));
        }
        for (const nom of definition.competences) this.rangs.addControl(nom, new FormControl<number | null>(creation?.rangs[nom] ?? null));
        if (!this.dnd()) {
          const repartition = this.culture()?.attributs.findIndex(ligne => definition.caracteristiques.every((nom, i) => this.scoresBase.controls[nom].value === ligne[i]));
          this.repartitionCulture.setValue(repartition !== undefined && repartition >= 0 ? repartition : null);
          if (this.culture()) for (const nom of definition.competences) this.corrigerRang(nom);
        }
        this.etape.set(0);
        this.error.set('');
      });
    });
  }

  choisirClasse() {
    this.selections.controls['competencesClasse'].setValue([]);
    this.selections.controls['expertises'].setValue([]);
    this.identite.controls['ordre'].setValue('');
    this.nettoyerCompetences();
  }

  choisirEspece() {
    this.selections.controls['competencesEspece'].setValue([]);
    this.identite.controls['lignage'].setValue('');
    this.identite.controls['donHumain'].setValue('');
    this.nettoyerCompetences();
  }

  choisirCulture() {
    const culture = this.culture();
    if (!culture) return;
    this.repartition(0);
    for (const controle of Object.values(this.ajustements.controls)) controle.setValue(0);
    for (const nom of this.definition().competences) this.rangs.controls[nom].setValue(culture.competences[nom] ?? 0);
    this.selections.controls['armes'].setValue([]);
    this.identite.controls['armePrincipale'].setValue('');
    this.identite.controls['armeSecondaire'].setValue('');
    this.selections.controls['favoriCulture'].setValue([]);
    this.identite.controls['particularite1'].setValue('');
    this.identite.controls['particularite2'].setValue('');
  }

  repartition(index: number) {
    const scores = this.culture()?.attributs[index];
    if (!scores) return;
    this.repartitionCulture.setValue(index);
    this.definition().caracteristiques.forEach((nom, i) => this.scoresBase.controls[nom].setValue(scores[i]));
  }

  choisirArmes() {
    const armes = [this.identite.controls['armePrincipale'].value, this.identite.controls['armeSecondaire'].value].filter(Boolean);
    this.selections.controls['armes'].setValue(armes);
    for (const nom of this.armes) this.rangs.controls[nom]?.setValue(0);
    armes.forEach((nom, i) => this.rangs.controls[nom]?.setValue(i === 0 ? 2 : 1));
  }

  libelle(nom: string) {
    const accents: Record<string, string> = { COEUR: 'Cœur', DEXTERITE: 'Dextérité', PRESENCE: 'Présence', ATHLETISME: 'Athlétisme',
      DISCRETION: 'Discrétion', ENIGMES: 'Énigmes', EPEES: 'Épées', MEDECINE: 'Médecine', REPRESENTATION: 'Représentation',
      PV_INITIAUX: 'Points de vie initiaux', BONUS_MAITRISE: 'Bonus de maîtrise',
      PERCEPTION_PASSIVE: 'Perception passive', EXPERIENCE_DEPENSEE: 'Expérience antérieure dépensée' };
    const texte = nom.toLowerCase().replaceAll('_', ' ');
    return accents[nom] ?? texte.charAt(0).toUpperCase() + texte.slice(1);
  }

  construireFiche(validee = false): FichePersonnage {
    const valeurs = (groupe: typeof this.scoresBase) => Object.fromEntries(Object.entries(groupe.getRawValue())
      .filter((entry): entry is [string, number] => entry[1] !== null));
    const identite = this.identite.getRawValue();
    const selections = this.selections.getRawValue();
    selections['maitrisesDon'] = [...selections['competencesDon'], ...identite['outilsDon'].split('\n').map(v => v.trim()).filter(Boolean).map(v => 'OUTIL:' + v)];
    selections['particularites'] = [identite['particularite1'], identite['particularite2']].filter(v => !!v.trim());
    for (const nom of this.definition().caracteristiques) selections['des_' + nom] = identite['des_' + nom]?.split(/[,;\s]+/).filter(Boolean) ?? [];
    const creation: ChoixCreation = { identite, selections, scoresBase: valeurs(this.scoresBase),
      ajustements: Object.fromEntries(Object.entries(valeurs(this.ajustements)).filter(([, v]) => v !== 0)),
      rangs: this.dnd() ? {} : valeurs(this.rangs) };
    return { systemeJeu: this.definition().id, niveau: this.personnage().fiche?.niveau ?? 1,
      caracteristiques: this.personnage().fiche?.caracteristiques ?? {}, competences: this.personnage().fiche?.competences ?? {},
      creation, creationValidee: validee };
  }

  verifier() {
    if (this.checking() || this.saving()) return;
    this.checking.set(true);
    this.error.set('');
    // A changed draft must never reuse the result of a previous verification.
    const fiche = this.construireFiche();
    if ([...Object.values(fiche.creation!.scoresBase), ...Object.values(fiche.creation!.ajustements), ...Object.values(fiche.creation!.rangs)].some(v => !Number.isInteger(v))) {
      this.checking.set(false); this.error.set('Saisissez des valeurs entières.'); return;
    }
    const signature = JSON.stringify(fiche.creation);
    this.service.apercuFiche(fiche).subscribe({
      next: apercu => { this.checking.set(false); if (signature === JSON.stringify(this.construireFiche().creation)) this.apercu.set(apercu); },
      error: () => { this.checking.set(false); this.error.set('Impossible de vérifier les choix de création.'); },
    });
  }

  enregistrer(validee = false) {
    if (this.saving() || !this.personnage().id) return;
    if (validee && (!this.apercu() || this.apercu()!.erreursCreation?.length || (this.personnage().fiche?.niveau ?? 1) !== 1)) return;
    this.saving.set(true);
    this.error.set('');
    this.service.enregistrerFiche(this.aventureId(), this.personnage().id!, this.construireFiche(validee)).subscribe({
      next: () => { this.saving.set(false); this.saved.emit(); },
      error: () => { this.saving.set(false); this.error.set('Impossible d’enregistrer la fiche. Le brouillon a été conservé dans le formulaire.'); },
    });
  }
}
