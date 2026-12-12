import { SearchItem } from "../api/graphql/queries/resolveTerms";

export function getSearchItemKey(item: SearchItem): string {
  return item.__typename === "BdcConcept"
    ? `BdcConcept:${item.conceptType}`
    : `Term:${item.id}`;
}
