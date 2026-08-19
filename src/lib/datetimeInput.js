// ============================================================
// <input type="datetime-local"> ⇄ timestamptz
// ============================================================
// The input speaks local wall-clock time with no zone; the column stores an
// instant. Converting with `toISOString().slice(0, 16)` is the usual mistake —
// it shifts an Ankleshwar evening back by five and a half hours, so an event
// reopened for editing shows the afternoon before.

const pad = (n) => String(n).padStart(2, '0');

/** Timestamp → the `YYYY-MM-DDTHH:mm` the input expects, in local time. */
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** The input's value → an ISO instant, or null when it was left blank. */
export const fromLocalInput = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
