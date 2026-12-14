import { erreursChoix } from './validation-creation';
import { nettoyerBonus, reprendreTirages, tiragesCaracteristiques } from './caracteristiques-dnd';
import { armesInitiales } from './choix-anneau-unique';
import { appliquerCatalogues, nettoyerDons } from './catalogues-creation';
import { Action, Creation, EtapeCreation, Guide, Schema } from './gestion-personnage-api';
import { schemaPublie } from './schema-publie';

export function aplatirEtapes(etapes: EtapeCreation[]): EtapeCreation[] {
  return etapes.flatMap(etape => [etape, ...aplatirEtapes(etape.substeps ?? [])]);
}

export function configurationHistorique(guide: Guide | null, creation: Creation | null): Record<string, unknown> {
  const donnees = objet(objet(creation?.data)['donnees']);
  const figee = objet(objet(donnees['historique'])['configuration']);
  if (Object.keys(figee).length) return figee;
  const historique = objet(objet(creation?.data)['origin'])['background'];
  const catalogue = objet(guide?.options)['backgroundDefinitions'];
  return objet(objet(Array.isArray(catalogue) ? catalogue.find(v => objet(v)['identifiant'] === historique) : undefined)['configuration']);
}


// Une même opération PATCH dessert plusieurs étapes du parcours D&D.
const champsPreparation: Record<string, string[]> = {
  DON_HISTORIQUE: ['dons'], MAITRISES_HISTORIQUE: ['capacites.outilsHistorique'],
  HERITAGE_ESPECE: ['heritage'], TAILLE: ['identite.taille'],
  CHOIX_ESPECE: ['capacites.competencesEspece', 'dons'],
  PASSE_PRESENT: ['identite.passe', 'identite.present'],
  APPARENCE_PERSONNALITE: ['identite.apparence', 'identite.personnalite'],
  AFFINER_PERSONNALITE: ['identite.apparence', 'identite.personnalite'],
  ALIGNEMENT: ['identite.alignement'], APTITUDES_CLASSE: ['capacites.ordre', 'capacites.styleCombat', 'capacites.invocation', 'capacites.expertises', 'capacites.bottesArmes', 'capacites.outilsClasse', 'capacites.langueRoublard'], SORTS_DEPART: ['sorts'],
  EQUIPEMENT_CLASSE: ['equipementClasse', 'outilEquipementClasse', 'achats', 'armurePortee', 'bouclierEquipe'],
  CLASSE_ARMURE: ['armurePortee', 'bouclierEquipe'], ARMES_DEPART: ['equipementClasse', 'achats'],
  AGE: ['identite.age'], GENRE: ['identite.genre'],
};

export function actionsEtape(etape: EtapeCreation, actions: Action[]): Action[] {
  const ids = etape.actionIds ?? [];
  return actions.filter(a => ids.includes(a.id) || a.stepIds?.includes(etape.id)
    || (etape.id === 'GENRE' && a.id === 'save-preparation'));
}

export function objet(valeur: unknown): Record<string, unknown> {
  return valeur && typeof valeur === 'object' && !Array.isArray(valeur) ? valeur as Record<string, unknown> : {};
}

export function libellesGuide(guide: Guide | null): Record<string, string> {
  const resultat: Record<string, string> = {};
  function lire(valeur: unknown) {
    if (Array.isArray(valeur)) { valeur.forEach(lire); return; }
    const o = objet(valeur);
    if (typeof o['identifiant'] === 'string' && typeof o['nom'] === 'string') resultat[o['identifiant']] = o['nom'];
    for (const [cle, v] of Object.entries(o)) {
      if (cle.startsWith('noms') || cle === 'mountTypes' || cle === 'optionalLanguages') {
        for (const [id, label] of Object.entries(objet(v))) if (typeof label === 'string') resultat[id] = label;
      } else if (typeof v === 'object') lire(v);
    }
  }
  lire(guide?.options);
  return resultat;
}

function restreindre(schema: Schema, chemins: string[]): Schema {
  const properties: Record<string, Schema> = {};
  for (const [nom, enfant] of Object.entries(schema.properties ?? {})) {
    if (chemins.includes(nom)) properties[nom] = enfant;
    else {
      const suite = chemins.filter(c => c.startsWith(nom + '.')).map(c => c.slice(nom.length + 1));
      if (suite.length) properties[nom] = restreindre(enfant, suite);
    }
  }
  return { ...schema, properties };
}

export function schemaEtape(action: Action, etape: string, guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown> = {}): Schema | undefined {
  if (!action.requestSchema) return undefined;
  if (action.requestSchema['x-initial-values']) return schemaPublie(action.requestSchema, saisie);
  const schema = structuredClone(action.requestSchema);
  const properties = schema.properties;
  if (!properties) return schema;
  // Les requêtes communes contiennent aussi les champs des autres opérations et systèmes.
  const requis = schema.required?.filter(n => n !== 'version' && n !== 'system') ?? [];
  if (requis.length) schema.properties = Object.fromEntries(Object.entries(properties).filter(([n]) => requis.includes(n)));
  const champsPublies = aplatirEtapes(guide?.steps ?? []).find(e => e.id === etape)?.fields;
  if (guide?.workflowVersion === 2 && champsPublies?.length) {
    const restreint = restreindre(schema, champsPublies);
    schema.properties = restreint.properties;
  } else if (guide?.workflowVersion !== 2 && action.id === 'save-preparation' && properties['preparation'] && champsPreparation[etape]) {
    schema.properties = { preparation: restreindre(properties['preparation'], champsPreparation[etape]) };
  }
  const profil = schema.properties?.['oneRingAttributeSet'];
  if (profil) {
    const culture = objet(objet(creation?.data)['origin'])['culture'];
    const profils = objet(objet(guide?.options)['culturalAttributes'])[String(culture)];
    const valeurs = Array.isArray(profils) ? profils : [];
    profil.enum = valeurs.map((_, i) => i + 1);
    profil['x-choice-cards'] = true;
    profil['x-labels'] = Object.fromEntries(valeurs.map((p, i) => {
      const attributs = objet(p);
      return [i + 1, `Profil ${i + 1} — Corps ${attributs['corps']}, Cœur ${attributs['coeur']}, Esprit ${attributs['esprit']}`];
    }));
  }
  const options = objet(guide?.options);
  const culture = objet(objet(creation?.data)['origin'])['culture'];
  const regles = objet(objet(options['cultureRules'])[String(culture)]);
  if (action.id === 'choose-features' && schema.properties?.['features']?.items && Array.isArray(regles['particularitesProposees'])) {
    schema.properties['features'].items.enum = regles['particularitesProposees'] as string[];
    Object.assign(schema.properties['features'], { 'x-choice-list': true, minItems: 2, maxItems: 2, title: 'Deux particularités' });
  }
  if (action.id === 'choose-skills' && creation?.system === 'THE_ONE_RING_2E') {
    for (const [champ, catalogue] of [['favorite', 'favoritesProposees'], ['primaryCombat', 'combatsPrincipauxProposes']]) {
      if (schema.properties?.[champ] && Array.isArray(regles[catalogue])) schema.properties[champ].enum = regles[catalogue] as string[];
    }
  }
  if (action.id === 'choose-skills' && creation?.system === 'THE_ONE_RING_2E' && schema.properties?.['secondaryCombat']) {
    const catalogue = options['combatSkills'];
    const combats = Array.isArray(catalogue) ? catalogue : [...new Set(Object.values(objet(options['cultureRules'])).flatMap(r => {
      const liste = objet(r)['combatsPrincipauxProposes']; return Array.isArray(liste) ? liste : [];
    }))];
    schema.properties['secondaryCombat'].enum = combats.filter(c => c !== saisie['primaryCombat']) as string[];
  }
  const finalisation = objet(options['finalisation']);
  function enrichir(s: Schema, nom = '') {
    const catalogue = nom === 'alignement' ? finalisation['nomsAlignements'] : nom === 'taille' ? finalisation['nomsTailles'] : undefined;
    if (catalogue && typeof catalogue === 'object') { s.enum = Object.keys(catalogue); s['x-labels'] = catalogue as Record<string, string>; }
    if (nom === 'dons' && s.items?.properties?.['identifiant'] && Array.isArray(finalisation['donsOrigine'])) s.items.properties['identifiant'].enum = finalisation['donsOrigine'] as string[];
    Object.entries(s.properties ?? {}).forEach(([n, enfant]) => enrichir(enfant, n));
    if (s.items) enrichir(s.items);
  }
  const config = configurationHistorique(guide, creation);
  const preparation = schema.properties?.['preparation'];
  const outils = preparation?.properties?.['capacites']?.properties?.['outilsHistorique'];
  if (etape === 'MAITRISES_HISTORIQUE' && outils) {
    const choix = objet(config['choixOutils']);
    const categories = Array.isArray(choix['categories']) ? choix['categories'] : [];
    const catalogue = objet(finalisation['outilsParCategorie']);
    outils.items = { type: 'string', enum: [...new Set(categories.flatMap(c => Array.isArray(catalogue[String(c)]) ? catalogue[String(c)] as string[] : []))] };
    outils['x-choice-list'] = true; outils.minItems = outils.maxItems = Number(choix['nombre'] ?? 1);
    outils.title = 'Outils ou instruments à choisir';
  }
  const dons = preparation?.properties?.['dons'];
  if (etape === 'DON_HISTORIQUE' && dons?.items?.properties && config['donOrigine']) {
    const don = String(config['donOrigine']);
    const magie = don.startsWith('INITIE_A_LA_MAGIE_');
    const maitrises = ['MUSICIEN', 'FACONNEUR', 'DOUE'].includes(don);
    const champs = dons.items.properties;
    for (const [nom, champ] of Object.entries(champs)) champ['x-hidden'] = !(magie ? ['caracteristiqueMagie', 'toursDeMagie', 'sortNiveau1'].includes(nom) : maitrises && nom === 'maitrises');
    dons['x-single-item'] = true; dons.title = 'Choix du don d’historique';
    dons.items.required = magie ? ['caracteristiqueMagie', 'toursDeMagie', 'sortNiveau1'] : maitrises ? ['maitrises'] : [];
    if (maitrises && champs['maitrises']) {
      const catalogue = objet(finalisation['outilsParDon'])[don];
      const acquises = [...(Array.isArray(config['competencesMaitrisees']) ? config['competencesMaitrisees'] : []), ...(Array.isArray(config['outilsMaitrises']) ? config['outilsMaitrises'] : [])];
      Object.assign(champs['maitrises'], { 'x-choice-list': true, minItems: 3, maxItems: 3, items: { type: 'string', enum: (Array.isArray(catalogue) ? catalogue : []).filter(v => !acquises.includes(v)) } });
    }
    if (magie) {
      if (champs['caracteristiqueMagie']) champs['caracteristiqueMagie'].enum = ['INTELLIGENCE', 'SAGESSE', 'CHARISME'];
      const classe = don.endsWith('CLERC') ? 'CLERIC' : don.endsWith('DRUIDE') ? 'DRUID' : 'WIZARD';
      const sorts = Array.isArray(finalisation['sorts']) ? finalisation['sorts'].filter(v => Array.isArray(objet(v)['classes']) && (objet(v)['classes'] as string[]).includes(classe)) : [];
      if (champs['toursDeMagie']) Object.assign(champs['toursDeMagie'], { 'x-choice-list': true, minItems: 2, maxItems: 2, items: { type: 'string', enum: sorts.filter(v => objet(v)['niveau'] === 0).map(v => String(objet(v)['identifiant'])) } });
      if (champs['sortNiveau1']) champs['sortNiveau1'].enum = sorts.filter(v => objet(v)['niveau'] === 1).map(v => String(objet(v)['identifiant']));
    }
  }
  enrichir(schema);
  appliquerCatalogues(schema, guide, creation, saisie);
  const identite = schema.properties?.['preparation']?.properties?.['identite'];
  const champRequis = ({ TAILLE: 'taille', AGE: 'age', ALIGNEMENT: 'alignement' } as Record<string, string>)[etape];
  if (identite && champRequis) identite.required = [champRequis];
  return schema;
}

export function valeursAction(action: Action, creation: Creation | null, guide: Guide | null = null): Record<string, unknown> {
  if (action.requestSchema?.['x-initial-values']) return { ...structuredClone(action.requestSchema['x-initial-values']), ...action.defaults };
  const data = objet(creation?.data);
  const donnees = objet(data['donnees']);
  const origine = objet(data['origin']);
  const requises = action.requestSchema?.required?.filter(n => n !== 'version' && n !== 'system');
  const champs = requises?.length ? requises : Object.keys(action.requestSchema?.properties ?? {});
  const valeurs: Record<string, unknown> = {};
  for (const nom of champs) {
    const valeur = data[nom] ?? donnees[nom] ?? origine[nom];
    const type = action.requestSchema?.properties?.[nom]?.type;
    if (valeur !== undefined && (type !== 'object' || (valeur !== null && typeof valeur === 'object' && !Array.isArray(valeur)))) valeurs[nom] = valeur;
  }
  if (action.id === 'set-identity') valeurs['name'] = creation?.name;
  if (action.id === 'set-attributes') {
    if (creation?.system === 'THE_ONE_RING_2E') valeurs['oneRingAttributeSet'] = data['attributeSet'];
    else valeurs['dnd'] = data['abilities'] ?? (tiragesCaracteristiques(creation).length ? { methode: 'TIRAGE_AUX_DES' } : {});
  }
  if (['choose-skills', 'choose-origin-proficiencies'].includes(action.id) && creation?.system === 'DND_2024') valeurs['competencesClasse'] = { competences: donnees['competencesClasse'] ?? [] };
  if (action.id === 'choose-languages' && creation?.system === 'DND_2024') valeurs['langues'] = { langues: donnees['languesChoisies'] ?? [] };
  if (['choose-background-equipment', 'choose-starting-equipment'].includes(action.id)) valeurs['equipementHistorique'] = { option: objet(donnees['equipementHistorique'])['identifiant'] };
  if (action.id === 'choose-calling-skills') {
    const p = objet(donnees['preparation']);
    valeurs['vocation'] = { favorites: p['favoritesVocation'] ?? [], ennemi: origine['calling'] === 'CHAMPION' ? p['ennemiVocation'] : null };
  }
  if (creation?.system === 'THE_ONE_RING_2E') {
    const p = objet(donnees['preparation']);
    if (action.id === 'choose-equipment') {
      const equipement = objet(p['equipement']);
      const articles = objet(guide?.options)['equipmentCatalog'];
      const identifiant = (v: unknown) => Array.isArray(articles) ? objet(articles.find(a => objet(a)['nom'] === objet(v)['nom']))['identifiant'] ?? null : null;
      valeurs['equipement'] = { objetsUtiles: p['objetsUtiles'] ?? [], selection: {
        armes: Array.isArray(objet(guide?.options)['livingStandards']) ? armesInitiales(guide, creation, equipement) : Array.isArray(equipement['armes']) ? equipement['armes'].map(identifiant).filter(Boolean) : [],
        armure: identifiant(equipement['armure']), casque: identifiant(equipement['casque']), bouclier: identifiant(equipement['bouclier']),
      } };
    }
    if (action.id === 'choose-experience') valeurs['experience'] = { rangs: p['rangsExperience'] ?? {} };
    if (action.id === 'choose-virtue' && p['vertu']) valeurs['vertu'] = p['vertu'];
    if (action.id === 'choose-reward' && p['recompense']) valeurs['recompense'] = p['recompense'];
    if (action.id === 'choose-languages') valeurs['langues'] = { langues: p['languesSupplementaires'] ?? [] };
  }
  if (action.id === 'choose-mount') valeurs['monture'] = objet(donnees['preparation'])['monture'] ?? { type: 'AUCUNE' };
  if (action.id === 'choose-features') valeurs['features'] = donnees['particularites'] ?? [];
  if (['save-preparation', 'choose-origin-proficiencies'].includes(action.id)) {
    const config = configurationHistorique(guide, creation);
    const p = objet(valeurs['preparation']);
    const dons = Array.isArray(p['dons']) ? p['dons'] : [];
    if (config['donOrigine'] && !dons.length) valeurs['preparation'] = { ...p, dons: [{ identifiant: config['donOrigine'], maitrises: [], toursDeMagie: [] }] };
  }
  return reprendreTirages(nettoyerBonus(nettoyerDons({ ...valeurs, ...action.defaults })), creation);
}

export function choixComplets(schema: Schema | undefined, valeur: unknown): boolean {
  return erreursChoix(schema, valeur).length === 0;
}
