import { ISODateString } from '../types/common';

export const DEFAULT_INCUBATION_DAYS = 13;
export const OVOSCOPY_OFFSET_DAYS = 5;
export const BANDING_WINDOW_START_DAYS = 5;
export const BANDING_WINDOW_END_DAYS = 10;
export const WEANING_OFFSET_DAYS = 30;

export function parseISO(date: ISODateString): Date {
  // Espera formato YYYY-MM-DD. Usa UTC para evitar drift por timezone.
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date: Date): ISODateString {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: ISODateString, days: number): ISODateString {
  const d = parseISO(date);
  d.setUTCDate(d.getUTCDate() + days);
  return toISO(d);
}

export function calculateHatchDate(
  layDate: ISODateString,
  incubationDays: number = DEFAULT_INCUBATION_DAYS,
): ISODateString {
  return addDays(layDate, incubationDays);
}

export interface ClutchScheduleDates {
  expectedHatchDate: ISODateString;
  ovoscopyDueDate: ISODateString;
  bandingWindowStart: ISODateString;
  bandingWindowEnd: ISODateString;
  weaningDueDate: ISODateString;
}

export function buildClutchSchedule(
  layDate: ISODateString,
  incubationDays: number = DEFAULT_INCUBATION_DAYS,
  weaningDays: number = WEANING_OFFSET_DAYS,
): ClutchScheduleDates {
  const expectedHatchDate = calculateHatchDate(layDate, incubationDays);
  return {
    expectedHatchDate,
    ovoscopyDueDate: addDays(layDate, OVOSCOPY_OFFSET_DAYS),
    bandingWindowStart: addDays(expectedHatchDate, BANDING_WINDOW_START_DAYS),
    bandingWindowEnd: addDays(expectedHatchDate, BANDING_WINDOW_END_DAYS),
    weaningDueDate: addDays(expectedHatchDate, weaningDays),
  };
}

export function todayISO(): ISODateString {
  return toISO(new Date());
}

export function formatBR(date: ISODateString): string {
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}
