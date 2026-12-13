import { normalizeTaxonomyProposalKey } from "@/lib/taxonomy-proposal-normalize";

function stem(word: string): string {
  return word.length > 4 ? word.slice(0, 4) : word;
}

/** Proto admin taxSimilar: up to 4 dictionary labels with overlapping word stems. */
export function taxonomySimilarCatalogNames(name: string, dictionary: readonly string[]): string[] {
  const words = normalizeTaxonomyProposalKey(name)
    .split(/[^a-zа-я0-9]+/)
    .filter((w) => w.length > 2)
    .map(stem);
  if (!words.length) return [];
  return dictionary
    .filter((label) => {
      const parts = normalizeTaxonomyProposalKey(label)
        .split(/[^a-zа-я0-9]+/)
        .filter((w) => w.length > 2)
        .map(stem);
      return parts.some((p) => words.includes(p));
    })
    .slice(0, 4);
}

export function findTaxonomyTwin(name: string, dictionary: readonly string[]): string | null {
  const key = normalizeTaxonomyProposalKey(name);
  if (key.length < 2) return null;
  const hit = dictionary.find((label) => normalizeTaxonomyProposalKey(label) === key);
  return hit ?? null;
}