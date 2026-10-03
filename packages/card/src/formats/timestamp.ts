/**
 * Time stamps in the files: `MM/DD/YYYY hh:mm:ss` (FS2 p.7), in the radio's local time.
 */

export function formatFileTimestamp(d: Date): string {
  const p = (n: number, w = 2): string => String(n).padStart(w, "0");
  return `${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Parses `MM/DD/YYYY hh:mm:ss` (the time part optional) by hand: `Date.parse` is specified only for
 * ISO strings. A date that does not exist (02/31) is rejected rather than rolled over.
 */
export function parseFileTimestamp(text: string | null | undefined): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec((text ?? "").trim());
  if (!m) return null;
  const [, mm, dd, yyyy, hh, mi, ss] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh ?? 0), Number(mi ?? 0), Number(ss ?? 0));
  if (Number.isNaN(d.getTime()) || d.getMonth() !== Number(mm) - 1 || d.getDate() !== Number(dd)) return null;
  return d;
}
