import { configurerAnneauUnique } from './choix-anneau-unique';
import { configurerCaracteristiques } from './caracteristiques-dnd';
import { Creation, Guide, Schema, libelleChamp } from './gestion-personnage-api';

const objet = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const liste = (v: unknown): unknown[] => Array.isArray(v) ? v : [];

/** Relie les champs aux catalogues du service ; aucun code de règle n'est demandé à l'utilisateur. */
export function appliquerCatalogues(schema: Schema, guide: Guide | null, creation: Creation | null, saisie: Record<string, unknown> = {}) {
  const options = objet(guide?.options), fin = objet(options['finalisation']);
  const data = objet(creation?.data), donnees = objet(data['donnees']), origine = objet(data['origin']);
  const configuration = (nom: string, catalogue: string, reference: string) => {
    const fixe = objet(objet(donnees[nom])['configuration']);
    return Object.keys(fixe).length ? fixe : objet(objet(liste(options[catalogue]).find(v => objet(v)['identifiant'] === origine[reference]))['configuration']);
  };
  const classe = configuration('classe', 'classDefinitions', 'characterClass');
  const historique = configuration('historique', 'backgroundDefinitions', 'background');
  const espece = configuration('espece', 'speciesDefinitions', 'species');
  const profil = objet(classe['profilCapacites']);
  const magie = objet(profil['magie']);
  const sorts = liste(fin['sorts']);
  const listeSorts = (niveau: number, classeSort = magie['listeSorts']) => sorts.filter(v => objet(v)['niveau'] === niveau && liste(objet(v)['classes']).includes(classeSort));
  const outilsPour = (choix: unknown) => liste(objet(choix)['categories']).flatMap(c => liste(objet(fin['outilsParCategorie'])[String(c)]));
  function choix(s: Schema, valeurs: unknown[], noms?: Record<string, string>) {
    s.enum = [...new Set(valeurs.map(v => v !== null && typeof v === 'object' ? String(objet(v)['identifiant']) : v))] as (string | number | null)[];
    if (noms) s['x-labels'] = noms;
  }
  function collection(s: Schema, valeurs: unknown[], nombre?: number) {
    s.items ??= { type: 'string' }; choix(s.items, valeurs);
    if (nombre !== undefined) { s['x-choice-list'] = true; s.minItems = s.maxItems = nombre; }
  }
  function lots(s: Schema, valeurs: unknown[]) {
    choix(s, valeurs, Object.fromEntries(valeurs.map(v => {
      const lot = objet(v), id = String(lot['identifiant']);
      return [id, `Option ${id} : ${[...liste(lot['objets']), ...(Number(lot['piecesOr']) ? [`${lot['piecesOr']} pièces d’or`] : [])].join(', ')}`];
    })));
  }
  const sauvegarde = objet(donnees['preparation']), brouillon = objet(saisie['preparation']);
  const capacites = { ...objet(sauvegarde['capacites']), ...objet(brouillon['capacites']) };
  const donsCourants = liste(brouillon['dons'] ?? sauvegarde['dons']);
  const prep: Record<string, unknown> = { ...sauvegarde, ...brouillon, capacites, dons: donsCourants };
  const languesFixes = new Set(['COMMUN', ...liste(classe['languesFixes'])]);
  const languesChoisies = liste(objet(saisie['langues'])['langues'] ?? donnees['languesChoisies']);
  const languesConnues = new Set([...languesFixes, ...languesChoisies]);
  const nomLangue = (v: unknown) => String(objet(fin['nomsLangues'])[String(v)] ?? libelleChamp(String(v)));
  const roublard = liste(classe['aptitudesNiveau1']).includes('ARGOT_DES_VOLEURS');
  const maitrisesDons = donsCourants.flatMap(v => liste(objet(v)['maitrises']));
  const outilsFixes = [...liste(classe['outilsMaitrises']), ...liste(historique['outilsMaitrises'])];
  const competencesClasse = liste(objet(saisie['competencesClasse'])['competences'] ?? donnees['competencesClasse']);
  const competencesAcquises = [...competencesClasse, ...liste(historique['competencesMaitrisees']), ...liste(capacites['competencesEspece'])];
  const competencesCatalogue = new Set([
    ...liste(options['classDefinitions']).flatMap(v => liste(objet(objet(v)['configuration'])['competencesProposees'])),
    ...liste(classe['competencesProposees']), ...competencesAcquises,
    ...(Array.isArray(fin['outils']) ? liste(objet(fin['outilsParDon'])['DOUE']).filter(v => !liste(fin['outils']).includes(v)) : []),
  ]);
  const formationsArmes = new Set(liste(classe['maitrisesArmes']));
  if (['PROTECTEUR', 'GARDIEN'].includes(String(capacites['ordre']))) formationsArmes.add('ARMES_DE_GUERRE');
  const armeMaitrisee = (v: unknown) => {
    const arme = objet(v);
    return formationsArmes.has(arme['categorie']) || formationsArmes.has(arme['identifiant'])
      || (arme['categorie'] === 'ARMES_DE_GUERRE' && ((formationsArmes.has('ARMES_DE_GUERRE_LEGERES') && arme['legere'])
        || (formationsArmes.has('ARMES_DE_GUERRE_FINESSE_OU_LEGERES') && (arme['finesse'] || arme['legere']))));
  };
  const lotClasse = objet(liste(classe['equipementsProposes']).find(v => objet(v)['identifiant'] === prep['equipementClasse']));
  const lotHistorique = objet(liste(historique['equipementsProposes']).find(v => objet(v)['identifiant'] === objet(saisie['equipementHistorique'])['option']) ?? donnees['equipementHistorique']);
  const objetsPossedes = [...liste(lotClasse['objets']), ...liste(lotHistorique['objets'])].map(String);
  const achats = liste(prep['achats']).map(v => objet(v)['identifiant']);
  const au = creation?.system === 'THE_ONE_RING_2E';
  function parcourir(s: Schema, chemin: string[], element = false) {
    if (element) {
      if (s.type === 'string' && !s.enum) s.enum = [];
      Object.entries(s.properties ?? {}).forEach(([n, enfant]) => parcourir(enfant, [...chemin, n]));
      if (s.items) parcourir(s.items, chemin, true);
      return;
    }
    const nom = chemin.at(-1) ?? '', parent = chemin.at(-2) ?? '';
    if (['passe', 'present', 'apparence', 'personnalite', 'genre'].includes(nom) && parent === 'identite') { s['x-free-text'] = true; s.title = ({ passe: 'Passé', present: 'Présent', apparence: 'Apparence', personnalite: 'Personnalité', genre: 'Genre' } as Record<string, string>)[nom] + ' (facultatif)'; }
    if (nom === 'name' || (au && nom === 'nom')) s['x-hidden'] = true;
    if (!au) {
      if (nom === 'scores' && parent === 'dnd') s.description = `Répartissez les six valeurs entre les caractéristiques. Tableau standard : ${liste(options['standardArray']).join(', ')}.`;
      if (nom === 'bonuses' && parent === 'dnd') {
        const autorises = liste(objet(options['backgroundBonuses'])[String(origine['background'])]);
        if (s.propertyNames && autorises.length) s.propertyNames.enum = autorises as string[];
        s.description = 'Bonus de l’historique : +2 à une caractéristique et +1 à une autre, ou +1 aux trois caractéristiques proposées.';
      }
      if (nom === 'tirages' && parent === 'dnd') s['x-hidden'] = true;
      if (nom === 'taille' && parent === 'identite' && liste(espece['taillesProposees']).length) choix(s, liste(espece['taillesProposees']));
      if (nom === 'equipementHistorique' && s.properties?.['option']) s.required = ['option'];
      if (nom === 'preparation') {
        const requis = ['equipementClasse', 'armurePortee'].filter(n => s.properties?.[n]);
        if (requis.length) s.required = [...new Set([...(s.required ?? []), ...requis])];
      }
      if (nom === 'option' && parent === 'equipementHistorique') lots(s, liste(historique['equipementsProposes']));
      if (nom === 'equipementClasse') lots(s, liste(classe['equipementsProposes']));
      if (nom === 'outilEquipementClasse') {
        choix(s, liste(capacites['outilsClasse']));
        s['x-hidden'] = !liste(lotClasse['objets']).some(v => String(v).includes('(au choix)'));
      }
      if (nom === 'outilEquipementHistorique') {
        choix(s, liste(objet(fin['outilsParCategorie'])['JEUX']));
        s['x-hidden'] = !liste(lotHistorique['objets']).includes('Jeu (au choix)') || liste(capacites['outilsHistorique']).length > 0;
      }
      if (nom === 'armurePortee') choix(s, ['AUCUNE', ...liste(fin['armures']).filter(v => objetsPossedes.includes(String(objet(v)['nom'])) || achats.includes(objet(v)['identifiant'])).map(v => objet(v)['identifiant'])], { AUCUNE: 'Aucune armure' });
      if (nom === 'bouclierEquipe') s['x-hidden'] = !objetsPossedes.includes('Bouclier') && !achats.includes('BOUCLIER');
      if (nom === 'identifiant' && parent === 'achats') choix(s, liste(fin['equipementAchetable']));
      if (nom === 'heritage' && parent === 'heritage') choix(s, Object.values(objet(espece['heritages'])));
      if (nom === 'caracteristiqueMagie' && parent === 'heritage') { choix(s, ['INTELLIGENCE', 'SAGESSE', 'CHARISME']); const h = objet(objet(espece['heritages'])[String(objet(objet(saisie['preparation'])['heritage'])['heritage'])]); s['x-hidden'] = !h['caracteristiqueMagieAuChoix']; }
      if (nom === 'competences' && parent === 'competencesClasse') collection(s, liste(classe['competencesProposees']).filter(v => !liste(historique['competencesMaitrisees']).includes(v) && !liste(capacites['competencesEspece']).includes(v) && !maitrisesDons.includes(v)), Number(classe['nombreCompetences'] ?? 0));
      if (nom === 'langues' && parent === 'langues') {
        collection(s, liste(fin['languesStandard']).filter(v => !languesFixes.has(v as string)), 2);
        s.title = 'Deux langues de départ';
        s.description = `Choisissez exactement deux langues standard différentes. Langues accordées automatiquement : ${[...languesFixes].map(nomLangue).join(', ')}. Elles ne comptent pas dans ces deux choix.`;
      }
      if (parent === 'capacites') {
        if (nom === 'ordre') choix(s, liste(profil['ordres']));
        if (nom === 'styleCombat') choix(s, liste(profil['stylesCombat']));
        if (nom === 'invocation') choix(s, liste(profil['invocations']));
        if (nom === 'bottesArmes') collection(s, liste(fin['armes']).filter(armeMaitrisee), Number(profil['nombreBottes'] ?? 0));
        if (nom === 'expertises') collection(s, [...competencesAcquises, ...maitrisesDons.filter(v => competencesCatalogue.has(v))], Number(profil['nombreExpertises'] ?? 0));
        if (nom === 'outilsClasse') collection(s, outilsPour(classe['choixOutils']).filter(v => !outilsFixes.includes(v) && !liste(capacites['outilsHistorique']).includes(v) && !maitrisesDons.includes(v)), Number(objet(classe['choixOutils'])['nombre'] ?? 0));
        if (nom === 'outilsHistorique') collection(s, outilsPour(historique['choixOutils']).filter(v => !outilsFixes.includes(v) && !liste(capacites['outilsClasse']).includes(v) && !maitrisesDons.includes(v)), Number(objet(historique['choixOutils'])['nombre'] ?? 0));
        if (nom === 'competencesEspece') collection(s, liste(espece['competencesProposees']).filter(v => !liste(historique['competencesMaitrisees']).includes(v) && !competencesClasse.includes(v) && !maitrisesDons.includes(v)), Number(espece['nombreCompetencesAuChoix'] ?? 0));
        if (nom === 'langueRoublard') {
          choix(s, liste(fin['languesRoublard']).filter(v => !languesConnues.has(v as string)));
          s['x-hidden'] = !roublard;
          s.title = 'Langue supplémentaire du roublard';
          s.description = `Choisissez une seule langue supplémentaire que vous ne connaissez pas déjà. Langues déjà acquises (${languesConnues.size}) : ${[...languesConnues].map(nomLangue).join(', ')}. L’argot des voleurs est acquis automatiquement et ne doit pas être choisi à nouveau.`;
        }
      }
      if (parent === 'dons') {
        if (nom === 'maitrises' && !s.items?.enum) collection(s, [...liste(fin['outils']), ...liste(options['classDefinitions']).flatMap(v => liste(objet(objet(v)['configuration'])['competencesProposees']))]);
        if (nom === 'toursDeMagie' && !s.items?.enum) collection(s, sorts.filter(v => objet(v)['niveau'] === 0));
        if (nom === 'sortNiveau1' && !s.enum) choix(s, sorts.filter(v => objet(v)['niveau'] === 1));
        if (nom === 'caracteristiqueMagie' && !s.enum) choix(s, ['INTELLIGENCE', 'SAGESSE', 'CHARISME']);
      }
      if (parent === 'sorts') {
        if (nom === 'toursDeMagie') collection(s, listeSorts(0), Number(magie['toursDeMagie'] ?? 0) + (['THAUMATURGE', 'MAGICIEN'].includes(String(objet(objet(saisie['preparation'])['capacites'])['ordre'])) ? 1 : 0));
        if (['prepares', 'grimoire'].includes(nom)) collection(s, listeSorts(1).filter(v => !liste(magie['toujoursPrepares']).includes(objet(v)['identifiant'])), Number(magie[nom === 'prepares' ? 'sortsPrepares' : 'sortsGrimoire'] ?? 0));
        if (nom === 'toursDuTome') collection(s, sorts.filter(v => objet(v)['niveau'] === 0), objet(objet(saisie['preparation'])['capacites'])['invocation'] === 'PACTE_DU_GRIMOIRE' ? 3 : 0);
        if (nom === 'rituelsDuTome') collection(s, sorts.filter(v => objet(v)['niveau'] === 1 && objet(v)['rituel'] === true), objet(objet(saisie['preparation'])['capacites'])['invocation'] === 'PACTE_DU_GRIMOIRE' ? 2 : 0);
        if (s['x-choice-list'] && s.maxItems === 0) s['x-hidden'] = true;
      }
      // Les aptitudes absentes de la configuration ne demandent aucune décision.
      if (parent === 'capacites' && (s.enum?.length === 0 || (s['x-choice-list'] && s.maxItems === 0))) s['x-hidden'] = true;
    } else {
      const vocation = origine['calling'];
      if (nom === 'vocation' && s.properties?.['favorites']) s.required = ['favorites', ...(vocation === 'CHAMPION' ? ['ennemi'] : [])];
      if (nom === 'ennemi' && parent === 'vocation') {
        choix(s, liste(options['ennemisChampion']), Object.fromEntries(liste(options['ennemisChampion']).map(v => [String(v), String(v)]))); s['x-hidden'] = vocation !== 'CHAMPION';
        s.title = 'Ennemi juré du Champion'; s.description = 'Choisissez le peuple ou la créature que votre personnage connaît particulièrement bien.';
      }
      if (nom === 'favorites' && parent === 'vocation') collection(s, liste(objet(options['callingFavouredSkills'])[String(vocation)]), 2);
      if (parent === 'equipement' && nom === 'combat') s['x-hidden'] = true;
      if (parent === 'selection') {
        const categorie = ({ armes: 'ARME', armure: 'ARMURE', casque: 'CASQUE', bouclier: 'BOUCLIER' } as Record<string, string>)[nom];
        const articles = liste(options['equipmentCatalog']).filter(v => objet(v)['categorie'] === categorie);
        if (nom === 'armes') collection(s, articles); else choix(s, [null, ...articles], { null: 'Aucun' });
      }
      if (nom === 'objetsUtiles') collection(s, liste(options['usefulItems']), Number(objet(options['usefulItemCounts'])[String(donnees['niveauDeVie'])] ?? 0));
      if (nom === 'type' && parent === 'monture') choix(s, Object.keys(objet(options['mountTypes'])), objet(options['mountTypes']) as Record<string, string>);
      if (nom === 'langues' && parent === 'langues') collection(s, Object.keys(objet(options['optionalLanguages'])));
    }
    // Les identifiants ne sont jamais saisis au clavier, même pour un catalogue incomplet.
    if (s.type === 'string' && !s.enum && !s['x-free-text'] && !s['x-hidden']) s.enum = [];
    Object.entries(s.properties ?? {}).forEach(([n, enfant]) => parcourir(enfant, [...chemin, n]));
    if (s.items) parcourir(s.items, chemin, true);
  }
  parcourir(schema, []);
  const champsCapacites = schema.properties?.['preparation']?.properties?.['capacites'];
  if (!au && roublard && champsCapacites?.properties?.['langueRoublard']) {
    champsCapacites.required = [...new Set([...(champsCapacites.required ?? []), 'langueRoublard'])];
  }
  const champsPreparation = schema.properties?.['preparation'];
  for (const nom of ['outilEquipementClasse', 'outilEquipementHistorique']) {
    if (champsPreparation?.properties?.[nom] && !champsPreparation.properties[nom]['x-hidden']) {
      champsPreparation.required = [...new Set([...(champsPreparation.required ?? []), nom])];
    }
  }
  if (!au) configurerCaracteristiques(schema, creation, saisie);
  if (au) configurerAnneauUnique(schema, guide, creation, saisie);
  const dons = schema.properties?.['preparation']?.properties?.['dons'];
  if (!au && dons?.items?.properties) {
    const courants = donsCourants;
    const nombre = espece['donOrigineAuChoix'] ? 2 : 1;
    if (!dons['x-single-item']) { dons.minItems = dons.maxItems = nombre; dons['x-fixed-items'] = 1; }
    const acquis = new Set([...competencesAcquises, ...outilsFixes, ...liste(capacites['outilsClasse']), ...liste(capacites['outilsHistorique'])]);
    const parDon = (index: number): Schema => {
      const s = structuredClone(dons.items!);
      const champs = s.properties!;
      const id = String(objet(courants[index])['identifiant'] ?? (index === 0 ? historique['donOrigine'] ?? '' : ''));
      const magique = id.startsWith('INITIE_A_LA_MAGIE_');
      const maitrises = ['MUSICIEN', 'FACONNEUR', 'DOUE'].includes(id);
      s.title = index === 0 ? 'Don de l’historique (automatique)' : 'Don supplémentaire de l’espèce';
      s.description = id && !magique && !maitrises ? 'Ce don ne demande aucun choix supplémentaire.' : undefined;
      s.required = ['identifiant', ...(magique ? ['caracteristiqueMagie', 'toursDeMagie', 'sortNiveau1'] : maitrises ? ['maitrises'] : [])];
      for (const [nom, champ] of Object.entries(champs)) champ['x-hidden'] = nom === 'identifiant' ? index === 0
        : !(magique ? ['caracteristiqueMagie', 'toursDeMagie', 'sortNiveau1'].includes(nom) : maitrises && nom === 'maitrises');
      if (index !== 0 && champs['identifiant']) choix(champs['identifiant'], liste(fin['donsOrigine']).filter(v => v === 'DOUE' || v !== historique['donOrigine']));
      if (magique) {
        const classeSort = id.endsWith('CLERC') ? 'CLERIC' : id.endsWith('DRUIDE') ? 'DRUID' : 'WIZARD';
        if (champs['caracteristiqueMagie']) choix(champs['caracteristiqueMagie'], ['INTELLIGENCE', 'SAGESSE', 'CHARISME']);
        if (champs['toursDeMagie']) collection(champs['toursDeMagie'], listeSorts(0, classeSort), 2);
        if (champs['sortNiveau1']) choix(champs['sortNiveau1'], listeSorts(1, classeSort));
      }
      if (maitrises && champs['maitrises']) {
        const autres = courants.flatMap((v, i) => i === index ? [] : liste(objet(v)['maitrises']));
        collection(champs['maitrises'], liste(objet(fin['outilsParDon'])[id]).filter(v => !acquis.has(v) && !autres.includes(v)), 3);
      }
      return s;
    };
    if (dons['x-single-item']) dons.items = parDon(0);
    else dons.prefixItems = Array.from({ length: Math.max(nombre, courants.length) }, (_, i) => parDon(i));
  }

}

/** Écarte les saisies d'un ancien don quand l'utilisateur en choisit un autre. */
export function nettoyerDons(valeur: Record<string, unknown>): Record<string, unknown> {
  const preparation = objet(valeur['preparation']);
  if (!Array.isArray(preparation['dons'])) return valeur;
  return { ...valeur, preparation: { ...preparation, dons: preparation['dons'].map(v => {
    const don = objet(v), id = String(don['identifiant'] ?? '');
    if (!id) return {};
    if (id.startsWith('INITIE_A_LA_MAGIE_')) return { identifiant: id, caracteristiqueMagie: don['caracteristiqueMagie'], toursDeMagie: don['toursDeMagie'] ?? [], sortNiveau1: don['sortNiveau1'], maitrises: [] };
    return { identifiant: id, caracteristiqueMagie: null, toursDeMagie: [], sortNiveau1: null, maitrises: ['DOUE', 'FACONNEUR', 'MUSICIEN'].includes(id) ? don['maitrises'] ?? [] : [] };
  }) } };
}
