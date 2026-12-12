import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { type SearchItem } from "../api/graphql/queries/resolveTerms";
import type {
  Criteria,
  CriteriaKind,
  CriteriaMatch,
} from "../hooks/useCohortSummary";
import { ValueRefinementValue } from "../components/Refinement/ValueRefinement";
import { FilterValues } from "../components/AdditionalFilters/AdditionalFilters";
import { getSearchItemKey } from "../utils/getSearchItemKey";

const without = (items: SearchItem[], item: SearchItem) =>
  items.filter((i) => getSearchItemKey(i) !== getSearchItemKey(item));

const addTo =
  (kind: CriteriaKind, item: SearchItem) =>
  (prev: Criteria): Criteria => ({
    ...prev,
    include: without(prev.include, item),
    exclude: without(prev.exclude, item),
    [kind]: [...without(prev[kind], item), item],
  });

const omitKey = <T,>(
  rec: Record<string, T>,
  key: string,
): Record<string, T> => {
  const { [key]: _removed, ...rest } = rec;
  return rest;
};

export const EMPTY_CRITERIA: Criteria = {
  include: [],
  exclude: [],
  match: "all",
};

interface CriteriaContextValue {
  criteria: Criteria;
  hasCriteria: boolean;
  include: (item: SearchItem) => void;
  exclude: (item: SearchItem) => void;
  remove: (kind: CriteriaKind) => (item: SearchItem) => void;
  setMatch: (match: CriteriaMatch) => void;
  reset: () => void;
  refinements: Record<string, ValueRefinementValue>;
  setRefinement: (item: SearchItem, next: ValueRefinementValue) => void;
  filters: FilterValues;
  setFilters: (next: FilterValues) => void;
}

const CriteriaContext = createContext<CriteriaContextValue | null>(null);

export function CriteriaProvider({
  children,
  initial = EMPTY_CRITERIA,
}: {
  children: ReactNode;
  initial?: Criteria;
}) {
  const [criteria, setCriteria] = useState<Criteria>(initial);
  const [refinements, setRefinements] = useState<
    Record<string, ValueRefinementValue>
  >({});
  const [filters, setFilters] = useState<FilterValues>({});

  const setRefinement = useCallback(
    (item: SearchItem, next: ValueRefinementValue) =>
      setRefinements((prev) => ({ ...prev, [getSearchItemKey(item)]: next })),
    [],
  );

  const include = useCallback(
    (item: SearchItem) => setCriteria(addTo("include", item)),
    [],
  );
  const exclude = useCallback(
    (item: SearchItem) => setCriteria(addTo("exclude", item)),
    [],
  );
  const remove = useCallback(
    (kind: CriteriaKind) => (item: SearchItem) => {
      setCriteria((prev) => ({ ...prev, [kind]: without(prev[kind], item) }));
      setRefinements((prev) => omitKey(prev, getSearchItemKey(item)));
    },
    [],
  );
  const setMatch = useCallback(
    (match: CriteriaMatch) => setCriteria((prev) => ({ ...prev, match })),
    [],
  );
  const reset = useCallback(() => {
    setCriteria(EMPTY_CRITERIA);
    setRefinements({});
    setFilters({});
  }, []);

  const value = useMemo(
    () => ({
      criteria,
      hasCriteria: criteria.include.length + criteria.exclude.length > 0,
      include,
      exclude,
      remove,
      setMatch,
      reset,
      refinements,
      setRefinement,
      filters,
      setFilters,
    }),
    [
      criteria,
      include,
      exclude,
      remove,
      setMatch,
      reset,
      refinements,
      setRefinement,
      filters,
    ],
  );

  return (
    <CriteriaContext.Provider value={value}>
      {children}
    </CriteriaContext.Provider>
  );
}

export const useCriteria = (): CriteriaContextValue => {
  const ctx = useContext(CriteriaContext);
  if (!ctx)
    throw new Error("useCriteria must be used inside <CriteriaProvider>");
  return ctx;
};
