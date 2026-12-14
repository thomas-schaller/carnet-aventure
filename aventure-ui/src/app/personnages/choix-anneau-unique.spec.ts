import { TestBed } from '@angular/core/testing';
import { ChampFiche } from './champ-fiche';
import { Creation, Guide, Schema } from './gestion-personnage-api';
import { armesInitiales, configurerAnneauUnique, depenseExperience } from './choix-anneau-unique';
import { choixComplets } from './creation-guidee';

const guide: Guide = { system: 'THE_ONE_RING_2E', name: 'Anneau Unique', actions: {}, links: {}, limitations: [], steps: [], options: {
  combatSkills: ['ARCS', 'EPEES', 'HACHES'], skillRanks: { AUCUNE: 0, NOVICE: 1, APPRENTI: 2 },
  nomsCompetences: { ARCS: 'Arcs', EPEES: 'Épées', CHANT: 'Chant', CHASSE: 'Chasse' },
  livingStandards: ['PAUVRE', 'FRUGAL', 'COURANT', 'PROSPERE'],
  equipmentByCulture: { HOBBITS: ['ARC', 'EPEE_COURTE', 'CUIR', 'MAILLES', 'COTTE', 'DAGUE'] },
  experienceBudget: 10, experienceCosts: { ARCS: { 0: 0, 1: 2, 2: 6, 3: 12 }, EPEES: { 0: 0, 1: 2, 2: 6, 3: 12 } },
  rewardTargets: { KEEN: ['ARME'], CLOSE_FITTING: ['ARMURE', 'CASQUE'] },
  equipmentCatalog: [
    { identifiant: 'ARC', nom: 'Arc', categorie: 'ARME', niveauDeVieMinimum: 'PAUVRE', arme: { competence: 'ARCS' } },
    { identifiant: 'GRAND_ARC', nom: 'Grand arc', categorie: 'ARME', niveauDeVieMinimum: 'PAUVRE', arme: { competence: 'ARCS' } },
    { identifiant: 'EPEE_COURTE', nom: 'Épée courte', categorie: 'ARME', niveauDeVieMinimum: 'PAUVRE', arme: { competence: 'EPEES' } },
    { identifiant: 'HACHE', nom: 'Hache', categorie: 'ARME', niveauDeVieMinimum: 'PAUVRE', arme: { competence: 'HACHES' } },
    { identifiant: 'DAGUE', nom: 'Dague', categorie: 'ARME', niveauDeVieMinimum: 'PAUVRE', arme: { competence: null } },
    { identifiant: 'CUIR', nom: 'Cuir', categorie: 'ARMURE', niveauDeVieMinimum: 'PAUVRE' },
    { identifiant: 'MAILLES', nom: 'Mailles', categorie: 'ARMURE', niveauDeVieMinimum: 'COURANT' },
    { identifiant: 'COTTE', nom: 'Cotte', categorie: 'ARMURE', niveauDeVieMinimum: 'PROSPERE' },
  ],
} };
const creation: Creation = { id: 'c', name: 'Bilbo', system: guide.system, version: 3, status: 'DRAFT', actions: {}, links: {}, nextActionIds: [], data: {
  origin: { culture: 'HOBBITS' }, donnees: { niveauDeVie: 'COURANT', competences: { ARCS: 'APPRENTI', EPEES: 'NOVICE', HACHES: 'AUCUNE' },
    preparation: { rangsExperience: { ARCS: 3, EPEES: 2 }, equipement: { armes: [{ nom: 'Arc', competence: 'ARCS' }, { nom: 'Épée courte', competence: 'EPEES' }], armure: { nom: 'Cuir' } } } },
} };

describe('Choix guidés de l’Anneau Unique', () => {
  it('propose une arme par compétence entraînée et filtre culture et niveau de vie', () => {
    const armes: Schema = { type: 'array', items: { type: 'string' } };
    const armure: Schema = { type: 'string' };
    const schema: Schema = { properties: { equipement: { properties: { selection: { properties: { armes, armure } } } } } };
    configurerAnneauUnique(schema, guide, creation, {});
    expect(armes.prefixItems?.[0].enum).toEqual(['ARC']);
    expect(armes.prefixItems?.[1].enum).toEqual(['EPEE_COURTE']);
    expect(armure.enum).toEqual([null, 'CUIR', 'MAILLES']);
    expect(choixComplets(armes, ['ARC'])).toBe(false);
    expect(choixComplets(armes, ['ARC', 'EPEE_COURTE'])).toBe(true);
    expect(choixComplets(armes, ['ARC', 'HACHE'])).toBe(false);
    expect(armesInitiales(guide, creation, {})).toEqual(['', '']);
    expect(armesInitiales(guide, creation, { armes: [{ nom: 'Arc', competence: 'ARCS' }, { nom: 'Épée courte', competence: 'EPEES' }, { nom: 'Dague', competence: null }] })).toEqual(['ARC', 'EPEE_COURTE', 'DAGUE']);
  });

  it('montre le rang courant et les coûts réels, sans demander un code ni une dépense à deviner', () => {
    const rangs: Schema = { type: 'object', propertyNames: { enum: ['ARCS', 'EPEES'] } };
    configurerAnneauUnique({ properties: { experience: { properties: { rangs } } } }, guide, creation, {});
    expect(rangs.properties?.['ARCS'].default).toBe(2);
    expect(rangs.properties?.['ARCS']['x-labels']?.['3']).toBe('Rang 3 — 6 PX');
    expect(depenseExperience(guide, creation, { experience: { rangs: { ARCS: 3, EPEES: 2 } } })).toEqual({ depense: 10, budget: 10 });
    expect(depenseExperience(guide, creation, { experience: { rangs: { ARCS: 3 } } })).toEqual({ depense: 6, budget: 10 });
  });

  it('remplace le numéro d’arme de la récompense par les armes réellement équipées', () => {
    const cible: Schema = { type: 'string' }, arme: Schema = { type: 'integer' };
    const schema: Schema = { properties: { recompense: { properties: { recompense: { type: 'string' }, cible, arme } } } };
    configurerAnneauUnique(schema, guide, creation, { recompense: { recompense: 'KEEN', cible: 'ARME' } });
    expect(cible.enum).toEqual(['ARME']);
    expect(arme.enum).toEqual([0, 1]); expect(arme['x-labels']).toEqual({ 0: 'Arc', 1: 'Épée courte' });
    configurerAnneauUnique(schema, guide, creation, { recompense: { recompense: 'CLOSE_FITTING', cible: 'ARMURE' } });
    expect(cible.enum).toEqual(['ARMURE']); expect(arme['x-hidden']).toBe(true);
  });

  it('ne demande des compétences que pour Maîtrise et un seuil que pour Prouesse', () => {
    const favorites: Schema = { type: 'array' }, seuil: Schema = { type: 'string' };
    const schema: Schema = { properties: { vertu: { properties: { vertu: { type: 'string' }, favorites, seuil } } } };
    configurerAnneauUnique(schema, guide, creation, { vertu: { vertu: 'CONFIDENCE' } });
    expect(favorites['x-hidden']).toBe(true); expect(seuil['x-hidden']).toBe(true);
    configurerAnneauUnique(schema, guide, creation, { vertu: { vertu: 'MASTERY' } });
    expect(favorites['x-hidden']).toBe(false); expect(favorites.items?.enum).toEqual(['CHANT', 'CHASSE']);
    configurerAnneauUnique(schema, guide, creation, { vertu: { vertu: 'PROWESS' } });
    expect(seuil['x-hidden']).toBe(false); expect(favorites['x-hidden']).toBe(true);
  });

  it('affiche explicitement Aucun pour un équipement absent', async () => {
    const fixture = TestBed.createComponent(ChampFiche);
    fixture.componentRef.setInput('schema', { type: 'string', enum: [null, 'CUIR'] });
    fixture.componentRef.setInput('value', null);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('select').selectedOptions[0].textContent).toBe('Aucun');
  });
});
