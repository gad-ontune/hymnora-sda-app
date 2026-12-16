/**
 * Local calendar arithmetic for the events page, kept out of the component so
 * it can be tested without a browser.
 *
 * Everything here is in the reader's own time zone on purpose: a gathering at
 * 09:00 is on the 19th for the person going to it, whatever UTC says.
 */

export const DAY_MS = 86_400_000;

/** A local date key (YYYY-MM-DD), so a calendar day can compare to an event. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Parse an API timestamp, refusing the empty and the impossible. */
export function parseStart(value?: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "Sat, 19 Dec" for a YYYY-MM-DD key. */
export function dayLabel(key: string): string {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/**
 * True when `date` falls inside the window the "this week" filter promises:
 * from the start of yesterday (a service already held still counts) through
 * the end of the day `days` ahead. Both ends are whole calendar days, not
 * rolling 24-hour blocks, so an evening event is never dropped at noon.
 */
export function withinWindow(date: Date, from: Date, days = 7): boolean {
  const first = new Date(from.getFullYear(), from.getMonth(), from.getDate() - 1);
  const last = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, 23, 59, 59, 999);
  return date >= first && date <= last;
}
