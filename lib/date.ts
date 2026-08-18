import { format, differenceInCalendarDays } from "date-fns";

// Date-only strings (e.g. "2026-08-17") are parsed as UTC midnight by the
// Date constructor. Compared against "now" in a timezone behind UTC, that
// can roll over to the previous local calendar day — e.g. a debt due today
// showing as overdue. A debt/due date has no inherent timezone; it's just a
// calendar day, so parse it as local midnight instead.
function parseCalendarDate(d: string | Date): Date {
  if (d instanceof Date) return d;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day);
  }
  return new Date(d);
}

export function formatDate(d: string | Date): string {
  return format(parseCalendarDate(d), "dd.MM.yyyy");
}

export function daysSince(d: string | Date): number {
  return differenceInCalendarDays(new Date(), parseCalendarDate(d));
}
