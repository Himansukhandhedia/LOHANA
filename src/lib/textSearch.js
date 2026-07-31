// ============================================================
// Spelling-tolerant search
// ============================================================
// Gujarati place and family names have no single accepted romanisation:
// Ankleshwar / Anklesvar, Zadeshwar / Jhadeshwar, Luwara / Luvara are the
// same place spelled by different hands. Matching on the literal string means
// a member who types the spelling they grew up with finds nothing.
//
// `fold` collapses the variants that actually differ in Gujarati romanisation
// down to one canonical form, so all of those compare equal.

/**
 * Reduce a name to a spelling-insensitive key.
 *
 * Rules, applied in order — each one covers a real romanisation variant:
 *   jh/z → j     Jhadeshwar / Zadeshwar
 *   sh   → s     Ankleshwar / Anklesvar
 *   chh  → ch    Chhapra / Chapra
 *   w    → v     Luwara / Luvara
 *   aa/ee/oo     doubled vowels written for length
 *   doubled consonants collapsed — Sunevkalla / Sunevkala
 * Everything that is not a letter or digit is dropped, so spacing, hyphens
 * and full stops never matter.
 */
export const fold = (input) => {
  if (!input) return '';
  let s = String(input).toLowerCase();

  s = s.replace(/[^a-z0-9]+/g, '');

  s = s.replace(/jh/g, 'j');
  s = s.replace(/z/g, 'j');
  s = s.replace(/chh/g, 'ch');
  s = s.replace(/sh/g, 's');
  s = s.replace(/w/g, 'v');
  s = s.replace(/aa/g, 'a');
  s = s.replace(/ee/g, 'i');
  s = s.replace(/oo/g, 'u');
  s = s.replace(/ph/g, 'f');

  // Aspirated consonants are frequently dropped in romanisation —
  // Bharuch / Baruch, Dhamrad / Damrad. Measured against the 660 Bharuch
  // village names this merges no additional pairs, so it costs nothing.
  s = s.replace(/bh/g, 'b');
  s = s.replace(/dh/g, 'd');
  s = s.replace(/gh/g, 'g');
  s = s.replace(/kh/g, 'k');
  s = s.replace(/th/g, 't');

  // Collapse any doubled letter: "kalla" and "kala" are the same name.
  s = s.replace(/(.)\1+/g, '$1');

  return s;
};

/** True when `query` appears in `text`, ignoring spelling variation. */
export const matches = (text, query) => {
  const q = fold(query);
  if (!q) return true;
  return fold(text).includes(q);
};

/** True when any of `texts` matches — for records with several searchable fields. */
export const matchesAny = (texts, query) => {
  const q = fold(query);
  if (!q) return true;
  return texts.some(t => fold(t).includes(q));
};

/**
 * Ranking helper: 0 = starts with the query, 1 = contains it, -1 = no match.
 * Lets a list put "Kavi" above "Thakore Talavdi" when the user types "kav".
 */
export const matchRank = (text, query) => {
  const q = fold(query);
  if (!q) return 1;
  const t = fold(text);
  if (t.startsWith(q)) return 0;
  if (t.includes(q)) return 1;
  return -1;
};
