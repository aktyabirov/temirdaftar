import { format, differenceInCalendarDays } from "date-fns";

export function formatDate(d: string | Date): string {
  return format(new Date(d), "dd.MM.yyyy");
}

export function daysSince(d: string | Date): number {
  return differenceInCalendarDays(new Date(), new Date(d));
}
