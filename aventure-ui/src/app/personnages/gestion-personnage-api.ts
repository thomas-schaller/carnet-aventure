import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { API_BASE_URL } from '../common/api-base-url';

export interface Lien { href: string; method: string; }
export interface Schema {
  type?: string | string[]; title?: string; enum?: (string | number | null)[];
  properties?: Record<string, Schema>; required?: string[]; items?: Schema; prefixItems?: Schema[];
  'x-fixed-items'?: number;
  'x-roll-values'?: number[];
  'x-clear-when-hidden'?: boolean;
  'x-hidden-value'?: unknown;
  'x-initial-values'?: Record<string, unknown>;
  'x-variants'?: { path: string; value: unknown; schema: Schema }[];
  'x-budget'?: { path: string; total: number; title: string; costs: Record<string, Record<string, number>> };
  'x-sections'?: { id: string; title: string; fields: string[]; facts: { label: string; values: string[] }[] }[];
  additionalProperties?: Schema | boolean; propertyNames?: Schema; minimum?: number;
  'x-labels'?: Record<string, string>;
  'x-choice-cards'?: boolean;
  'x-choice-list'?: boolean; 'x-single-item'?: boolean; 'x-hidden'?: boolean; 'x-free-text'?: boolean;
  uniqueItems?: boolean; minItems?: number; maxItems?: number; description?: string; default?: unknown;
}
export interface Action extends Lien {
  id: string; label: string; requestSchema?: Schema; defaults: Record<string, unknown>;
  available?: boolean; stepIds?: string[];
}
export interface EtapeCreation {
  id: string; label: string; actionIds: string[]; substeps?: EtapeCreation[]; implemented?: boolean; fields?: string[]; description?: string;
}
export interface Guide {
  system: string; name: string; links: Record<string, Lien>; actions: Record<string, Action>;
  options?: unknown;
  steps: EtapeCreation[]; limitations: string[]; workflowVersion?: number;
  summary?: { titre: string; valeur: string }[];
}
export interface Creation {
  id: string; name: string; system: string; version: number; status: string;
  links: Record<string, Lien>; actions: Record<string, Action>; nextActionIds: string[]; nextStep?: string | null; data?: unknown;
}
@Injectable({ providedIn: 'root' })
export class GestionPersonnageApi {
  private http = inject(HttpClient);
  private base = inject(API_BASE_URL);
  appeler<T>(lien: Lien, body?: unknown, contexte?: { aventure: string; personnage: string }) {
    const prefixe = contexte ? `/aventure/${contexte.aventure}/personnage/${contexte.personnage}` : '';
    return this.http.post<T>(`${this.base}${prefixe}/gestion-personnage/appeler`, {
      href: lien.href, method: lien.method, body,
    });
  }
  rattacher(aventure: string, personnage: string, creationId: string) {
    return this.http.put(`${this.base}/aventure/${aventure}/personnage/${personnage}/fiche`, { creationId });
  }
  configuration() { return this.http.get<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage`); }
  configurer(url: string) { return this.http.post<EtatGestionPersonnage>(`${this.base}/configuration/gestion-personnage/tester`, { url }); }
}
export interface EtatGestionPersonnage { url: string; disponible: boolean; message: string; dateTest: string; }
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof HttpErrorResponse) {
    let corps: unknown = erreur.error;
    for (let i = 0; i < 3 && typeof corps === 'string'; i++) {
      const texte = corps.trim();
      try { corps = JSON.parse(texte); } catch { return texte && !texte.startsWith('<') ? texte : messageHttp(erreur.status); }
    }
    if (corps && typeof corps === 'object') {
      const detail = (corps as Record<string, unknown>)['detail'] ?? (corps as Record<string, unknown>)['message'];
      if (typeof detail === 'string' && detail.trim()) return detail;
    }
    return messageHttp(erreur.status);
  }
  return erreur instanceof Error ? erreur.message : 'Le gestionnaire de personnages est indisponible. Réessayez.';
}
function messageHttp(statut: number): string {
  if (statut === 0) return 'Impossible de joindre le serveur. Vérifiez la connexion puis réessayez ; vos choix sont conservés.';
  if (statut === 409) return 'La fiche a été modifiée ailleurs. Rechargez sa version avant de réessayer ; vos saisies sont conservées tant que vous ne rechargez pas.';
  if (statut === 400 || statut === 422) return 'Le gestionnaire a refusé cette sélection. Vérifiez les choix de cette étape puis réessayez.';
  return 'Le gestionnaire de personnages est indisponible. Réessayez ; vos choix sont conservés.';
}

export function libelleChamp(nom: string, conserverInconnu = false): string {
  const noms: Record<string, string> = {
    competences: 'Compétences', competencesClasse: 'Compétences de classe', equipementHistorique: 'Équipement d’historique',
    ARMURES_LEGERES: 'Armures légères', ARMURES_INTERMEDIAIRES: 'Armures intermédiaires', ARMURES_LOURDES: 'Armures lourdes', BOUCLIERS: 'Boucliers',
    ARMES_COURANTES: 'Armes courantes', ARMES_DE_GUERRE: 'Armes de guerre', ARMES_DE_GUERRE_LEGERES: 'Armes de guerre légères', ARMES_DE_GUERRE_FINESSE_OU_LEGERES: 'Armes de guerre Finesse ou Légères',
    identite: 'Identité', taille: 'Taille', passe: 'Passé', present: 'Présent', apparence: 'Apparence',
    personnalite: 'Personnalité', alignement: 'Alignement', genre: 'Genre', corps: 'Corps', coeur: 'Cœur', esprit: 'Esprit',
    identifiant: 'Choix', caracteristiqueMagie: 'Caractéristique de magie', toursDeMagie: 'Tours de magie', sortNiveau1: 'Sort de niveau 1',
    maitrises: 'Maîtrises', capacites: 'Aptitudes', dons: 'Dons', sorts: 'Sorts', heritage: 'Héritage',
    equipementClasse: 'Équipement de classe', outilEquipementClasse: 'Outil de classe', outilEquipementHistorique: 'Outil de l’historique',
    armurePortee: 'Armure portée', bouclierEquipe: 'Bouclier équipé', achats: 'Achats',
    recompense: 'Récompense', vertu: 'Vertu', cible: 'Pièce à améliorer', arme: 'Arme', seuil: 'Seuil de réussite',
    CORPS: 'Corps', COEUR: 'Cœur', ESPRIT: 'Esprit', ARME: 'Arme', ARMURE: 'Armure', CASQUE: 'Casque', BOUCLIER: 'Bouclier',
    option: 'Lot d’équipement', selection: 'Équipement à emporter', objetsUtiles: 'Objets utiles',
    armes: 'Armes', armure: 'Armure', casque: 'Casque', bouclier: 'Bouclier',
    ordre: 'Ordre', styleCombat: 'Style de combat', invocation: 'Invocation', bottesArmes: 'Bottes d’armes', expertises: 'Expertises',
    outilsClasse: 'Outils de classe', outilsHistorique: 'Outils d’historique', competencesEspece: 'Compétences d’espèce', langueRoublard: 'Langue du roublard',
    prepares: 'Sorts préparés', grimoire: 'Grimoire', toursDuTome: 'Tours du Tome', rituelsDuTome: 'Rituels du Tome', quantite: 'Quantité',
    selected: 'Sélection', available: 'Disponible', required: 'Obligatoire', description: 'Description',
    bonuses: 'Bonus', methode: 'Méthode', tirages: 'Tirages', favorite: 'Compétence favorite',
    primaryCombat: 'Compétence de combat principale', secondaryCombat: 'Compétence de combat secondaire',
    favorites: 'Compétences favorites', ennemi: 'Ennemi juré',
    features: 'Particularités', calling: 'Vocation', culturalAttributes: 'Profils d’attributs par culture',
    callings: 'Vocations', cultureRules: 'Règles culturelles', virtues: 'Vertus', rewards: 'Récompenses',
    callingFavouredSkills: 'Compétences favorites de vocation', culturalAttributeChoices: 'Choix du bonus culturel',
    equipmentCatalog: 'Catalogue d’équipement', mountTypes: 'Types de monture', mountVigour: 'Vigueur des montures',
    optionalLanguages: 'Langues supplémentaires', classes: 'Classes', standardArray: 'Tableau standard',
    speciesDefinitions: 'Espèces disponibles', classDefinitions: 'Classes disponibles', backgroundDefinitions: 'Historiques disponibles',
    backgroundBonuses: 'Bonus des historiques', nomsCaracteristiques: 'Noms des caractéristiques',
    methodesCaracteristiques: 'Méthodes de détermination des caractéristiques', coutsCaracteristiques: 'Coût des caractéristiques',
    TABLEAU_STANDARD: 'Tableau standard', ACHAT_DE_POINTS: 'Achat de points', TIRAGE_AUX_DES: 'Tirage aux dés',
    FORCE: 'Force', DEXTERITE: 'Dextérité', CONSTITUTION: 'Constitution', INTELLIGENCE: 'Intelligence', SAGESSE: 'Sagesse', CHARISME: 'Charisme',
    STRENGTH: 'Force', DEXTERITY: 'Dextérité', WISDOM: 'Sagesse', CHARISMA: 'Charisme',
    name: 'Nom', nom: 'Nom', system: 'Système', characterClass: 'Classe', species: 'Espèce',
    background: 'Historique', culture: 'Culture', vocation: 'Vocation', age: 'Âge',
    attributeSet: 'Profil des attributs', oneRingAttributeSet: 'Profil des attributs',
    method: 'Méthode', scores: 'Scores', assignments: 'Répartition', preparation: 'Préparation',
    dnd: 'D&D', oneRing: 'Anneau Unique', origin: 'Origine', abilities: 'Caractéristiques',
    calculated: 'Valeurs calculées', data: 'Données', donnees: 'Choix enregistrés',
    level: 'Niveau', experience: 'Expérience', choices: 'Choix', choice: 'Choix',
  };
  return noms[nom] ?? (conserverInconnu ? nom : nom.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLocaleLowerCase('fr'));
}
