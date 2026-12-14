import { Action, Creation, EtapeCreation, Guide } from './gestion-personnage-api';
import { actionsEtape, aplatirEtapes, configurationHistorique, objet } from './creation-guidee';

const titres: Record<string, string> = {
  CLASSE: 'Classe', ORIGINES: 'Origines', HISTORIQUE: 'Historique', DON_HISTORIQUE: 'Choix du don', MAITRISES_ORIGINES: 'Maîtrises et don', EQUIPEMENT_ORIGINES: 'Équipement de départ',
  MAITRISES_HISTORIQUE: 'Outils de l’historique', EQUIPEMENT_HISTORIQUE: 'Équipement d’historique',
  ESPECE: 'Espèce', HERITAGE_ESPECE: 'Lignée', TAILLE: 'Taille', CHOIX_ESPECE: 'Talents de l’espèce',
  PASSE_PRESENT: 'Passé et présent (facultatif)', LANGUES: 'Langues', CARACTERISTIQUES: 'Caractéristiques',
  GENERER_VALEURS: 'Valeurs initiales', ATTRIBUER_VALEURS: 'Répartition', AJUSTER_VALEURS: 'Bonus d’historique',
  APPARENCE_PERSONNALITE: 'Apparence et personnalité (facultatif)', ALIGNEMENT: 'Alignement', AFFINER_PERSONNALITE: 'Personnalité',
  FINALISATION: 'Finitions', COMPETENCES_CLASSE: 'Compétences', APTITUDES_CLASSE: 'Aptitudes', SORTS_DEPART: 'Sorts',
  EQUIPEMENT_CLASSE: 'Équipement', CLASSE_ARMURE: 'Armure', ARMES_DEPART: 'Armes', AGE: 'Âge', GENRE: 'Genre (facultatif)', NOM: 'Nom',
  VERIFICATION_FINALE: 'Vérification', FINALISER: 'Finalisation', CULTURE: 'Culture', AVANTAGE_CULTUREL: 'Bonus culturel',
  ATTRIBUTS: 'Attributs', RANGS_COMPETENCES: 'Compétences', PARTICULARITES: 'Particularités', NOM_AGE: 'Âge',
  VOCATION: 'Vocation', EXPERIENCE_ACQUISE: 'Expérience', EQUIPEMENT_DEPART: 'Équipement',
  LANGUES_OPTIONNELLES: 'Langues', MONTURE: 'Monture', VAILLANCE_SAGESSE: 'Atouts', VERTU: 'Vertu', RECOMPENSE: 'Récompense',
};
export const titreEtape = (etape?: EtapeCreation) => etape ? titres[etape.id] ?? etape.label : '';


export function etapeAvecChoix(etape: EtapeCreation, actions: Action[], guide: Guide | null, creation: Creation | null): boolean {
  if (['NOM', 'AFFINER_PERSONNALITE'].includes(etape.id)) return false;
  if (!actionsEtape(etape, actions).length) return false;
  const config = configurationHistorique(guide, creation);
  if (etape.id === 'MAITRISES_HISTORIQUE' && Object.keys(config).length) return Number(objet(config['choixOutils'])['nombre']) > 0;
  return true;
}

/** Regroupement de présentation ; les décisions et leur ordre restent ceux du guide. */
export function regrouperEtapes(etapes: EtapeCreation[], systeme?: string): EtapeCreation[] {
  const toutes = aplatirEtapes(etapes);
  const groupes: [string, string, string[]][] = systeme === 'THE_ONE_RING_2E' ? [
    ['ORIGINES_AU', 'Origines', ['CULTURE', 'AVANTAGE_CULTUREL', 'ATTRIBUTS', 'SEUILS_REUSSITE', 'CARACTERISTIQUES_DERIVEES']],
    ['TALENTS_AU', 'Talents', ['RANGS_COMPETENCES', 'PARTICULARITES', 'NOM_AGE', 'VOCATION', 'EXPERIENCE_ACQUISE']],
    ['EQUIPEMENT_AU', 'Équipement', ['EQUIPEMENT_DEPART', 'LANGUES_OPTIONNELLES', 'MONTURE']],
    ['ATOUTS_AU', 'Atouts', ['VAILLANCE_SAGESSE', 'RANGS_INITIAUX', 'RECOMPENSE', 'VERTU']],
    ['FINAL_AU', 'Finalisation', ['FINALISER']],
  ] : [
    ['CLASSE_DND', 'Classe', ['CLASSE', 'NIVEAU_EXPERIENCE', 'FORMATIONS_ARMURES']],
    ['ORIGINES_DND', 'Origines', ['ORIGINES', 'HISTORIQUE', 'MAITRISES_ORIGINES', 'EQUIPEMENT_ORIGINES', 'DON_HISTORIQUE', 'MAITRISES_HISTORIQUE', 'EQUIPEMENT_HISTORIQUE', 'ESPECE', 'HERITAGE_ESPECE', 'TAILLE', 'CHOIX_ESPECE', 'LANGUES']],
    ['CARACTERISTIQUES_DND', 'Caractéristiques', ['CARACTERISTIQUES', 'GENERER_VALEURS', 'ATTRIBUER_VALEURS', 'AJUSTER_VALEURS', 'MODIFICATEURS']],
    ['IDENTITE_DND', 'Alignement', ['PASSE_PRESENT', 'APPARENCE_PERSONNALITE', 'ALIGNEMENT', 'AFFINER_PERSONNALITE', 'GENRE', 'NOM']],
    ['FINITIONS_DND', 'Finaliser', ['FINALISATION', 'COMPETENCES_CLASSE', 'APTITUDES_CLASSE', 'SORTS_DEPART', 'EQUIPEMENT_CLASSE', 'JETS_SAUVEGARDE', 'BONUS_COMPETENCES', 'PERCEPTION_PASSIVE', 'POINTS_VIE', 'DES_VIE', 'INITIATIVE', 'CLASSE_ARMURE', 'ARMES_DEPART', 'AGE', 'VERIFICATION_FINALE', 'FINALISER']],
  ];
  const connus = new Set(groupes.flatMap(([, , ids]) => ids));
  return [
    ...groupes.map(([id, label, ids]) => ({ id, label, actionIds: [], substeps: toutes.filter(e => ids.includes(e.id)).map(e => ({ ...e, label: titreEtape(e), substeps: [] })) })).filter(g => g.substeps.length),
    ...etapes.filter(e => !connus.has(e.id)),
  ];
}

export function consigneEtape(id: string, guide: Guide | null, creation: Creation | null, labels: Record<string, string>): string {
  const config = configurationHistorique(guide, creation);
  const don = String(config['donOrigine'] ?? '');
  switch (id) {
    case 'PARTICULARITES': return 'Choisissez exactement deux particularités parmi celles de votre culture. Elles décrivent les traits distinctifs de votre personnage. Cochez deux propositions ci-dessous.';
    case 'RANGS_COMPETENCES': return 'Choisissez une compétence favorite de votre culture, une compétence de combat principale au rang 2, puis une autre compétence de combat au rang 1.';
    case 'MAITRISES_HISTORIQUE': {
      const choix = objet(config['choixOutils']);
      const categories = Array.isArray(choix['categories']) ? choix['categories'].map(c => labels[String(c)] ?? String(c)).join(', ') : '';
      return `Votre historique accorde des maîtrises automatiquement. Il vous reste à choisir ${choix['nombre'] ?? 1} outil(s) ou instrument(s) parmi : ${categories}.`;
    }
    case 'DON_HISTORIQUE': return `Votre historique accorde le don ${labels[don] ?? don}. ` +
      (don === 'MUSICIEN' ? 'Choisissez trois instruments que vous ne maîtrisez pas déjà.'
        : don === 'FACONNEUR' ? 'Choisissez trois outils d’artisan que vous ne maîtrisez pas déjà.'
        : don === 'DOUE' ? 'Choisissez trois nouvelles maîtrises de compétences ou d’outils.'
        : don.startsWith('INITIE_A_LA_MAGIE') ? 'Choisissez la caractéristique de magie, deux tours de magie et un sort de niveau 1.'
        : 'Ce don est attribué automatiquement ; aucun choix supplémentaire n’est nécessaire.');
    case 'CHOIX_ESPECE': return 'Choisissez les compétences supplémentaires de votre espèce et, si elle en accorde un, ajoutez son don. Le don d’historique est déjà enregistré. Les sorts ne sont demandés que pour un don d’initiation à la magie.';
    case 'HISTORIQUE': return 'Choisissez votre historique. Le don, les compétences et les maîtrises fixes sont attribués automatiquement. Seuls les choix supplémentaires vous seront demandés.';
    default: return '';
  }
}
