/**
 * Kay's search engine: forgiving, ranked, and small enough to run on every
 * keystroke in the browser. The same code ranks the full /search results on
 * the server, so suggestions and results always agree.
 *
 * How a match is scored, per word typed:
 *   exact word                 1.00
 *   word starts with it        0.85–0.95  (as-you-type: "henn" → hennessy)
 *   inside a word (4+ letters) 0.60
 *   typo (1 edit, 2 for 6+)    0.45–0.75  (also against the start of longer
 *                                          words, so "henes" → hennessy)
 * Each word's best score is weighted by the field it hit (name counts most).
 * Every word must match something; if nothing matches all words, the best
 * partial matches are returned instead, so a search never comes back empty
 * just because of one odd word.
 */

import { SEARCH_SYNONYMS } from "@/lib/products/catalog-attributes";

export type SearchField = { text: string | null | undefined; weight: number };

export type SearchHit<T> = {
  item: T;
  score: number;
  /** True when every typed word was found without needing typo tolerance. */
  exact: boolean;
};

/** Gift-language synonyms on top of the catalogue ones. */
const EXTRA_SYNONYMS: Record<string, string[]> = {
  whiskey: ["whisky"],
  whisky: ["whiskey", "scotch"],
  scotch: ["whisky"],
  champagne: ["champagne", "sparkling", "wine"],
  bubbly: ["champagne"],
  wine: ["champagne"],
  liquor: ["drinks", "whisky", "cognac", "vodka", "gin", "tequila"],
  alcohol: ["drinks", "whisky", "cognac", "vodka", "gin", "tequila", "champagne"],
  drink: ["drinks"],
  booze: ["drinks"],
  mum: ["parents", "mother", "her"],
  mom: ["parents", "mother", "her"],
  mother: ["parents", "mum", "her"],
  dad: ["parents", "father", "him"],
  father: ["parents", "dad", "him"],
  husband: ["him"],
  boyfriend: ["him"],
  men: ["him", "mens"],
  man: ["him", "mens"],
  wife: ["her"],
  girlfriend: ["her"],
  women: ["her", "womens"],
  woman: ["her", "womens"],
  kid: ["kids"],
  child: ["kids"],
  children: ["kids"],
  baby: ["baby", "kids"],
  bday: ["birthday"],
  birthday: ["birthday", "celebration"],
  perfume: ["fragrance", "parfum", "edp", "cologne"],
  fragrance: ["perfume"],
  cologne: ["perfume"],
  flowers: ["bouquet", "roses"],
  flower: ["bouquet", "roses"],
  roses: ["bouquet"],
  bouquet: ["flowers"],
  iphone: ["phone"],
  samsung: ["galaxy", "phone"],
  ps5: ["playstation"],
  ps: ["playstation"],
  playstation: ["ps5"],
  cakes: ["cake"],
  chocolates: ["chocolate"],
  corporate: ["corporate", "office", "client"],
};

/** Words that carry no meaning on their own in a gift search. */
const STOP_WORDS = new Set(["a", "an", "the", "for", "to", "of", "and", "with", "my", "gift", "gifts", "present", "presents", "some"]);

/** Lowercase, strip accents and punctuation, split letters from digits. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/&/g, " and ")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function tokenize(value: string): string[] {
  const n = normalizeText(value);
  return n ? n.split(" ") : [];
}

/** Optimal-string-alignment distance (counts a swap as one edit), capped at `max + 1`. */
function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const la = a.length;
  const lb = b.length;
  let prevPrev = new Array<number>(lb + 1).fill(0);
  let prev = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i += 1) {
    const cur = new Array<number>(lb + 1);
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= lb; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prevPrev[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = cur;
  }
  return prev[lb];
}

/**
 * Typos allowed for a typed word. Very short words must be spelled right
 * (otherwise "dad" matches "day"), and two typos are only forgiven when the
 * first letter is right, since people rarely mistype the first letter.
 */
function allowedEdits(typed: string, word: string): number {
  if (typed.length < 4) return 0;
  if (typed.length < 6 || typed[0] !== word[0]) return 1;
  return 2;
}

/** How well a typed word matches one indexed word (0 = not at all). */
export function wordScore(typed: string, word: string): { score: number; fuzzy: boolean } {
  if (typed === word) return { score: 1, fuzzy: false };
  if (word.startsWith(typed)) {
    // Short fragments ("h") count, but less than a fuller prefix.
    return { score: 0.85 + 0.1 * (typed.length / word.length), fuzzy: false };
  }
  if (typed.length >= 4 && word.includes(typed)) return { score: 0.6, fuzzy: false };

  const max = allowedEdits(typed, word);
  if (max === 0) return { score: 0, fuzzy: false };

  const whole = editDistance(typed, word, max);
  if (whole <= max) return { score: 0.75 - 0.15 * whole, fuzzy: true };

  // Typo while still typing: compare with the start of a longer word.
  if (word.length > typed.length) {
    let best = max + 1;
    for (const len of [typed.length - 1, typed.length, typed.length + 1]) {
      if (len < 3 || len > word.length) continue;
      best = Math.min(best, editDistance(typed, word.slice(0, len), max));
    }
    if (best <= max) return { score: 0.65 - 0.15 * best, fuzzy: true };
  }
  return { score: 0, fuzzy: false };
}

function synonymsOf(word: string): string[] {
  return [...(EXTRA_SYNONYMS[word] ?? []), ...(SEARCH_SYNONYMS[word] ?? [])].flatMap(tokenize);
}

type Posting = { doc: number; weight: number };

/**
 * A prepared, searchable collection. Build it once (it indexes every word),
 * then call `search` as often as you like.
 */
export class SearchIndex<T> {
  private items: T[];
  private names: string[];
  /** word → which documents contain it, and in which field weight. */
  private vocab = new Map<string, Posting[]>();
  private wordCache = new Map<string, { word: string; score: number; fuzzy: boolean }[]>();

  constructor(items: T[], fields: (item: T) => SearchField[], name: (item: T) => string) {
    this.items = items;
    this.names = items.map((item) => normalizeText(name(item)));
    items.forEach((item, doc) => {
      const best = new Map<string, number>();
      for (const field of fields(item)) {
        if (!field.text) continue;
        for (const word of tokenize(field.text)) {
          if ((best.get(word) ?? 0) < field.weight) best.set(word, field.weight);
        }
      }
      for (const [word, weight] of best) {
        const list = this.vocab.get(word);
        if (list) list.push({ doc, weight });
        else this.vocab.set(word, [{ doc, weight }]);
      }
    });
  }

  get size() {
    return this.items.length;
  }

  /** Indexed words matching one typed word, with their scores (memoised). */
  private matchesFor(typed: string) {
    const cached = this.wordCache.get(typed);
    if (cached) return cached;
    const out: { word: string; score: number; fuzzy: boolean }[] = [];
    for (const word of this.vocab.keys()) {
      const r = wordScore(typed, word);
      if (r.score > 0) out.push({ word, ...r });
    }
    if (this.wordCache.size > 500) this.wordCache.clear();
    this.wordCache.set(typed, out);
    return out;
  }

  search(query: string, limit = Infinity): SearchHit<T>[] {
    const words = tokenize(query);
    const meaningful = words.filter((w) => !STOP_WORDS.has(w));
    const typed = meaningful.length ? meaningful : words;
    if (!typed.length) return [];

    const n = this.items.length;
    const total = new Float64Array(n);
    const matched = new Uint16Array(n);
    const fuzzyOnly = new Uint8Array(n);

    for (const word of typed) {
      const best = new Float64Array(n);
      const bestFuzzy = new Uint8Array(n);
      const consider = (w: string, factor: number) => {
        for (const m of this.matchesFor(w)) {
          for (const p of this.vocab.get(m.word)!) {
            // Typo matches only count in meaningful fields, not descriptions.
            if (m.fuzzy && p.weight < 1) continue;
            const s = m.score * factor * p.weight;
            if (s > best[p.doc]) {
              best[p.doc] = s;
              bestFuzzy[p.doc] = m.fuzzy ? 1 : 0;
            }
          }
        }
      };
      consider(word, 1);
      for (const syn of synonymsOf(word)) if (syn !== word) consider(syn, 0.8);

      for (let d = 0; d < n; d += 1) {
        if (best[d] > 0) {
          total[d] += best[d];
          matched[d] += 1;
          if (bestFuzzy[d]) fuzzyOnly[d] = 1;
        }
      }
    }

    const phrase = normalizeText(query);
    const need = typed.length;
    const hits: SearchHit<T>[] = [];
    let anyComplete = false;
    for (let d = 0; d < n; d += 1) {
      if (matched[d] === need) {
        anyComplete = true;
        break;
      }
    }
    for (let d = 0; d < n; d += 1) {
      if (!matched[d]) continue;
      if (anyComplete && matched[d] < need) continue;
      let score = total[d] + matched[d] * 2;
      if (phrase && this.names[d].startsWith(phrase)) score += 3;
      else if (phrase.length >= 3 && this.names[d].includes(phrase)) score += 1.5;
      hits.push({ item: this.items[d], score, exact: matched[d] === need && !fuzzyOnly[d] });
    }
    hits.sort((a, b) => b.score - a.score);
    // Drop the weak tail: anything far below the best match is noise.
    if (hits.length) {
      const floor = hits[0].score * 0.4;
      while (hits.length && hits[hits.length - 1].score < floor) hits.pop();
    }
    return Number.isFinite(limit) ? hits.slice(0, limit) : hits;
  }
}
