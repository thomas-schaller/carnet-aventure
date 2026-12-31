import { BlocPresentation } from './univers.model';

export interface CategorieEncyclopedique {
  id: string;
  universId: string;
  nom: string;
}

export interface ResumeArticle {
  id: string;
  categorieId: string;
  titre: string;
}

export interface ArticleEncyclopedique extends ResumeArticle {
  universId: string;
  blocs: BlocPresentation[];
}

export interface SaisieArticle {
  categorieId: string;
  titre: string;
  blocs: BlocPresentation[];
}
