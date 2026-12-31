// Données fictives : aucune lecture de base ni de service réel.
const date = '2026-12-15T10:00:00Z';
const dnd = {
  nom: 'Élise Brume', classe: 'Roublard', niveau: 3, historique: 'Voyageuse',
  espece: 'Humaine', alignement: 'Neutre bon', experience: 900,
  classeArmure: 15, pointsVie: 21, deVie: 'd8', initiative: 3, perceptionPassive: 14,
  caracteristiques: { FORCE: 10, DEXTERITE: 16, CONSTITUTION: 14, INTELLIGENCE: 12, SAGESSE: 13, CHARISME: 10 },
  jetsSauvegarde: { FORCE: 0, DEXTERITE: 5, CONSTITUTION: 2, INTELLIGENCE: 3, SAGESSE: 1, CHARISME: 0 },
  bonusCompetences: { ATHLETISME: 0, ACROBATIES: 5, ESCAMOTAGE: 5, DISCRETION: 7, ARCANES: 1, HISTOIRE: 1, INVESTIGATION: 3, NATURE: 1, RELIGION: 1, DRESSAGE: 1, INTUITION: 1, MEDECINE: 1, PERCEPTION: 5, SURVIE: 1, TROMPERIE: 2, INTIMIDATION: 0, REPRESENTATION: 0, PERSUASION: 0 },
  maitrises: ['ACROBATIES', 'ESCAMOTAGE', 'DISCRETION', 'INVESTIGATION', 'PERCEPTION', 'TROMPERIE'],
  mecanique: { pointsVieMaximum: 24, bonusMaitrise: 2, vitessePieds: 30, expertises: ['DISCRETION', 'PERCEPTION'], attaques: [{ arme: 'Rapière', bonusAttaque: 5, desDegats: '1d8', bonusDegats: 3 }] },
  equipement: ['Rapière', 'Arc court', 'Sac de voyage'], langues: ['Commun', 'Elfique'],
};
const anneau = {
  nom: 'Maël des Collines', culture: 'Hobbit', vocation: 'Messager', age: 35, niveauDeVie: 'Modeste',
  attributs: { corps: 4, coeur: 6, esprit: 4 }, seuilsReussite: { corps: 16, coeur: 14, esprit: 16 },
  endurance: 20, espoir: 14, parade: 15, charge: 5, protection: 1, vaillance: 1, sagesse: 1,
  derivees: { enduranceMax: 22, espoirMax: 14 },
  competences: { PRESENCE: 'ADEPTE', ATHLETISME: 'NOVICE', VIGILANCE: 'ADEPTE', CHASSE: 'NOVICE', CHANT: 'ADEPTE', ARTISANAT: 'NOVICE', INSPIRATION: 'ADEPTE', VOYAGE: 'EXPERT', INTUITION: 'ADEPTE', SOINS: 'NOVICE', COURTOISIE: 'ADEPTE', ART_GUERRE: 'NOVICE', PERSUASION: 'ADEPTE', DISCRETION: 'EXPERT', INSPECTION: 'NOVICE', EXPLORATION: 'ADEPTE', ENIGMES: 'ADEPTE', CONNAISSANCES: 'NOVICE', ARCS: 'ADEPTE', EPEES: 'NOVICE' },
  favorites: ['VOYAGE', 'DISCRETION'], particularites: ['Curieux', 'Prudent'],
};
const pnj = (id, name, description, ponderation = 1) => ({ id, name, description, ponderation, historique: '', inventaire: [], estJoueur: false });
const joueur = (id, sheet, systemeJeu) => ({ ...pnj(id, sheet.nom, 'Explorateur des anciennes routes.'), estJoueur: true,
  fiche: { systemeJeu, niveau: 1, creationValidee: true, caracteristiques: sheet.caracteristiques ?? sheet.attributs, competences: sheet.bonusCompetences ?? {} },
  referenceFiche: { id: 'fiche-' + id, systemeJeu, urlService: 'http://gestion-personnage:8080' } });
export const aventures = [
  { id: 'brume', titre: 'Les lanternes de Brumeval', notes: 'Une enquête dans les villages de la vallée.', chaosFactor: 5, systemeJeu: 'DND_2024',
    scenes: [
      { id: 's1', numeroScene: 1, titre: 'Arrivée à Brumeval', description: '<p>La brume se lève sur le vieux pont. Un marchand demande de l’aide.</p>', maitrise: 'MAITRISEE', chaosAvant: 5, chaosApres: 4 },
      { id: 's2', numeroScene: 2, titre: 'La tour abandonnée', description: '<p>Des traces récentes mènent à la porte de la tour.</p>', maitrise: 'HORS_CONTROLE', chaosAvant: 4, chaosApres: 5 },
    ],
    objectifs: [
      { id: 'o1', description: 'Découvrir l’origine des lanternes disparues', statut: 'ACTIVE', ponderation: 3 },
      { id: 'o2', description: 'Retrouver le marchand de la vallée', statut: 'RESOLVED', ponderation: 1 },
      { id: 'o3', description: 'Explorer le passage sous la tour', statut: 'ACTIVE', ponderation: 2 },
    ],
    personnages: [joueur('elise', dnd, 'DND_2024'), pnj('arden','Arden','Marchand ambulant, inquiet pour son frère.', 2), pnj('mira','Mira','Gardienne du vieux pont.',3)],
    communautes: [{ id: 'c1', nom: 'Brumeval', taille: 'VILLAGE', description: 'Un village au pied de la forêt.', ponderation: 2, traitsDistinctifs: ['Brume matinale'], lieuxInteret: ['Vieux pont','Tour abandonnée'], individusNotables: [] }],
  },
  { id: 'collines', titre: 'Au-delà des collines', notes: 'Un voyage sur les sentiers oubliés.', chaosFactor: 4, systemeJeu: 'THE_ONE_RING_2E', scenes: [], objectifs: [], communautes: [], personnages: [joueur('mael', anneau, 'THE_ONE_RING_2E')] },
];
const entree = (id, type, contenu, donnees = {}) => ({ id, date, numeroScene: 3, type, contenu, donnees });
export const journal = { numeroScene: 3, chaos: 5, resume: '<p>Une lueur traverse la forêt.</p>', entrees: [
  entree('j1', 'TEST_SCENE', 'La scène commence comme prévu.', { resultat: 'PREVUE', de: '8' }),
  entree('j2', 'NOTE', 'Élise suit les traces jusqu’à une clairière.'),
  entree('j3', 'ORACLE', 'La porte est-elle ouverte ? → Oui', { resultat: 'OUI' }),
] };
export const systemes = [
  { id: 'DND_2024', libelle: 'D&D 5e (2024)', caracteristiques: [], competences: [] },
  { id: 'THE_ONE_RING_2E', libelle: 'L’Anneau Unique v2', caracteristiques: [], competences: [] },
];
export const mots = { url: 'http://generateur-mots:8080', disponible: true, tables: ['action1', 'action2', 'description1', 'description2'], message: 'Connexion réussie · 4 tables disponibles', dateTest: date };
export const gestion = { url: 'http://gestion-personnage:8080', disponible: true, message: 'Connexion réussie', dateTest: date };
export function fiche(href) {
  if (/^\/api\/v1\/character-creations\/fiche-(mael|elise)\/tests$/.test(href)) {
    return { version: 1, tests: [] };
  }
  const id = href.split('/').pop();
  const tor = id === 'fiche-mael';
  if (!['fiche-mael', 'fiche-elise'].includes(id)) throw new Error('Fiche inattendue : ' + href);
  if (href.includes('/character-creations/')) {
    return { id, name: tor ? anneau.nom : dnd.nom, system: tor ? 'THE_ONE_RING_2E' : 'DND_2024', version: 1, status: 'FINALIZED', actions: {}, nextActionIds: [], data: {},
      links: { self: { href, method: 'GET' }, sheet: { href: '/api/v1/' + (tor ? 'the-one-ring' : 'dnd') + '/character-sheets/' + id, method: 'GET' } } };
  }
  if (href.includes('/character-sheets/')) return tor ? anneau : dnd;
  throw new Error('Lien inattendu : ' + href);
}
