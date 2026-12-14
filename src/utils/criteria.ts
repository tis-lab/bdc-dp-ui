import { SearchItem } from "../api/graphql/queries/resolveTerms";

export type CriteriaKind = "include" | "exclude";
export type CriteriaMatch = "all" | "any";

export interface Criteria {
  include: SearchItem[];
  exclude: SearchItem[];
  match: CriteriaMatch;
}
