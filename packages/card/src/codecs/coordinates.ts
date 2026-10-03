/**
 * Latitude and longitude: the files store decimal degrees with up to six decimals (FS2 p.7); a range
 * is in miles with one decimal (FS2 p.13).
 */

/** A latitude or longitude as the files write it: six decimals. */
export function formatDegrees(v: number): string {
  return v.toFixed(6);
}

/** A range in miles as the files write it: one decimal. */
export function formatRange(v: number): string {
  return v.toFixed(1);
}

/**
 * Degrees as degrees, minutes and seconds, for display when the location format is DMS
 * (GpsOption, FS2 p.22): `41 03'11.34`, negative with a leading `-`. Seconds are rounded to
 * hundredths.
 */
// UNVERIFIED: re-derive from FS2 p.22
// FS2 names the DMS setting but not the text the scanner shows; this layout is this package's choice.
export function toDms(degrees: number): string {
  const neg = degrees < 0;
  const hundredths = Math.round(Math.abs(degrees) * 360000);
  const d = Math.floor(hundredths / 360000);
  const m = Math.floor((hundredths % 360000) / 6000);
  const s = (hundredths % 6000) / 100;
  return `${neg ? "-" : ""}${d} ${String(m).padStart(2, "0")}'${s.toFixed(2).padStart(5, "0")}`;
}

/**
 * Parses `DD MM'SS.ss`, `DD MM SS.ss` or a plain decimal. Null when it is not a coordinate of the
 * given kind (latitude within 90, longitude within 180, minutes and seconds under 60).
 */
export function parseCoordinate(text: string, latitude: boolean): number | null {
  const t = text.trim();
  if (t === "") return null;
  const limit = latitude ? 90 : 180;
  if (!/[ ']/.test(t)) {
    const n = Number(t);
    return Number.isFinite(n) && Math.abs(n) <= limit ? n : null;
  }
  const parts = t.split(/[ ']+/).filter((p) => p !== "");
  if (parts.length > 3) return null;
  const [dText = "", mText = "0", sText = "0"] = parts;
  const deg = Number(dText);
  const min = Number(mText);
  const sec = Number(sText);
  if (![deg, min, sec].every(Number.isFinite)) return null;
  if (Math.abs(deg) > limit || min < 0 || min >= 60 || sec < 0 || sec >= 60) return null;
  const v = Math.abs(deg) + min / 60 + sec / 3600;
  return Number((dText.startsWith("-") ? -v : v).toFixed(6));
}

/** False for the unset location (0, 0) and for anything out of range. */
export function isValidLocation(lat: number, lon: number): boolean {
  return !(lat === 0 && lon === 0) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}
