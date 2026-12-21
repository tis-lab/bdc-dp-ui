const LOWERCASE_WORDS = new Set(["or", "and", "of", "in"]);

/** "BLACK_OR_AFRICAN_AMERICAN" -> "Black or African American". */
export const enumToLabel = (code: string): string =>
  code
    .toLowerCase()
    .split("_")
    .map((word, i) =>
      i > 0 && LOWERCASE_WORDS.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");

/**
 * UCUM unit as display text: "mm[Hg]" -> "mmHg", "mg/g{creat}" -> "mg/g creat",
 * "mL/min/{1.73_m2}" -> "mL/min/1.73 m2".
 */
export const ucumToLabel = (unit: string): string =>
  unit
    .replace(/[[\]]/g, "")
    .replace(/\{([^}]*)\}/g, (_, note: string, at: number, all: string) =>
      at > 0 && all[at - 1] !== "/" ? ` ${note}` : note,
    )
    .replace(/_/g, " ");

/** "RNAProduct" -> "RNA Product". */
export const splitCamelCase = (id: string): string =>
  id
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2") // camelCase boundary
    .replaceAll(/([A-Z])(?=[A-Z][a-z])/g, "$1 ") // acronym boundary: XMLParser → XML Parser
    .trim();
