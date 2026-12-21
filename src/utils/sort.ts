// Same order as the default .sort(), written out so it's explicit and
// identical in every browser and locale. focus is part of the query key.
export const sortByCodePoint = (a: string, b: string) =>
  a < b ? -1 : a > b ? 1 : 0;
