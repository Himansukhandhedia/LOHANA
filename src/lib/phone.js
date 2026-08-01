// ============================================================
// Indian phone numbers — one dialable form
// ============================================================
// Directory entries arrive in three shapes: `02642 240300` (STD code with the
// trunk prefix), `+91 2642 240300` (international), and occasionally a bare
// `9825306787`. A `tel:` link built from the raw string is not reliably
// dialable — the trunk `0` is meaningful only inside India, and a bare number
// with no area code will not connect a landline at all.
//
// Everything with a 10-digit national number is stored as E.164 (+91…), which
// dials correctly from any handset. Short codes and toll-free numbers are left
// exactly as published: `tel:+91108` does not work, `tel:108` does.

/** Short emergency/service codes — 112, 100, 108, 1077, 19123 … */
const isShortCode = (digits) => digits.length <= 5;

/** 1800 / 1860 toll-free lines, dialled without a country code. */
const isTollFree = (digits) => /^(1800|1860)\d+$/.test(digits);

/**
 * The national significant number: 10 digits, trunk `0` and country code
 * stripped. Returns null when the input is not a normal subscriber number.
 */
export const nationalNumber = (input) => {
  let d = String(input || '').replace(/\D/g, '');
  if (!d) return null;

  if (d.startsWith('91') && d.length === 12) d = d.slice(2);
  else if (d.startsWith('0')) d = d.replace(/^0+/, '');

  return d.length === 10 ? d : null;
};

/**
 * A string safe to put in `tel:`.
 *
 * 10-digit numbers become +91XXXXXXXXXX; short codes and toll-free numbers
 * pass through untouched.
 */
export const toDialable = (input) => {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return '';
  if (isShortCode(digits) || isTollFree(digits)) return digits;

  const national = nationalNumber(input);
  return national ? `+91${national}` : digits;
};

/**
 * Human-readable form for the screen.
 *
 * Landlines are grouped by STD code so `+912642240300` reads as
 * `+91 2642 240300` — the shape people in Bharuch actually recognise.
 * Mobiles (starting 6–9) group as 5+5.
 */
export const formatPhone = (input) => {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return '';
  if (isShortCode(digits) || isTollFree(digits)) return digits;

  const n = nationalNumber(input);
  if (!n) return String(input);

  // Mobile numbers begin 6–9 and have no area code to split off.
  if (/^[6-9]/.test(n)) return `+91 ${n.slice(0, 5)} ${n.slice(5)}`;

  // Landline: Bharuch district STD codes are 4 digits (2642, 2646, 2645…).
  return `+91 ${n.slice(0, 4)} ${n.slice(4)}`;
};
