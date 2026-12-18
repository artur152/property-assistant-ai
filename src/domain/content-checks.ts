import type { Feature, ListingInput } from "./listing";
import { STYLE_GUIDE } from "./style-guide";

export type FlagCode = "unsupported_claim" | "discriminatory" | "banned_word";

export interface Flag {
  code: FlagCode;
  message: string;
}

/** Keyword patterns per feature. All matched with word boundaries. */
const FEATURE_KEYWORDS: Record<Feature, string[]> = {
  balcony: ["balcony", "balconies"],
  elevator: ["elevator", "lift"],
  parking: ["parking", "garage"],
  garden: ["garden"],
  furnished: ["furnished"],
  pets_allowed: ["pets", "pet-friendly"],
};

const DISCRIMINATORY_PHRASES = [
  "no families",
  "no children",
  "no foreigners",
  "young professionals only",
  "singles only",
  "no students",
];

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Whole-word, case-insensitive match. */
function hasWord(text: string, word: string): boolean {
  return new RegExp(`\\b${escapeRegex(word)}\\b`, "i").test(text);
}

/** Keyword-based checks. Advisory only: false positives/negatives are possible. */
export function checkDescription(text: string, input: ListingInput): Flag[] {
  const flags: Flag[] = [];

  for (const [feature, keywords] of Object.entries(FEATURE_KEYWORDS) as [Feature, string[]][]) {
    if (input.features.includes(feature)) continue;
    const hit = keywords.find((k) => hasWord(text, k));
    if (hit) {
      flags.push({ code: "unsupported_claim", message: `Mentions "${hit}" but "${feature}" is not in the listing features` });
    }
  }

  const roomPattern = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)[- ]rooms?\b/gi;
  for (const match of text.matchAll(roomPattern)) {
    const raw = match[1].toLowerCase();
    const count = NUMBER_WORDS[raw] ?? Number(raw);
    if (count !== input.rooms) {
      flags.push({ code: "unsupported_claim", message: `Text says ${count} rooms but the listing has ${input.rooms}` });
    }
  }

  for (const phrase of DISCRIMINATORY_PHRASES) {
    if (hasWord(text, phrase)) {
      flags.push({ code: "discriminatory", message: `Discriminatory phrase: "${phrase}"` });
    }
  }

  for (const word of STYLE_GUIDE.bannedWords) {
    if (hasWord(text, word)) {
      flags.push({ code: "banned_word", message: `Banned word: "${word}"` });
    }
  }

  return flags;
}
