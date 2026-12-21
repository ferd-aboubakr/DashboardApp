import { Language, SeverityLevel } from '../types';

const CASA_TZ = 'Africa/Casablanca';

function getLocale(lang: Language): string {
  if (lang === 'ar') return 'ar-MA';
  return 'fr-MA';
}

export function formatCasablancaTime(iso: string | null | undefined, lang: Language): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(getLocale(lang), {
    timeZone: CASA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatCasablancaDateTime(iso: string | null | undefined, lang: Language): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(getLocale(lang), {
    timeZone: CASA_TZ,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatCasablancaHourLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-MA', {
    timeZone: CASA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatCasablancaDayLabel(isoDate: string, lang: Language): string {
  // isoDate is YYYY-MM-DD
  const date = new Date(`${isoDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(getLocale(lang), {
    timeZone: CASA_TZ,
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function getCasablancaDateKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CASA_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function isSameDayInCasablanca(iso: string, refDate: Date = new Date()): boolean {
  return getCasablancaDateKey(iso) === getCasablancaDateKey(refDate.toISOString());
}

export function isWithinLast24Hours(iso: string, refTimeMs: number = Date.now()): boolean {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return false;
  const diff = refTimeMs - ts;
  return diff >= -60_000 && diff <= 24 * 60 * 60 * 1000;
}

export function formatNumber(
  value: number | null | undefined,
  options?: { maximumFractionDigits?: number; minimumFractionDigits?: number },
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: options?.maximumFractionDigits ?? 0,
    minimumFractionDigits: options?.minimumFractionDigits ?? 0,
  }).format(value);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function getSeverityColor(severity: SeverityLevel): string {
  if (severity === 'critical' || severity === 'high') return '#E4572E';
  if (severity === 'medium' || severity === 'low') return '#E8B93E';
  return '#B9C4B4';
}

export function getSeverityRank(severity: SeverityLevel): number {
  switch (severity) {
    case 'critical':
      return 4;
    case 'high':
      return 3;
    case 'medium':
      return 2;
    case 'low':
      return 1;
  }
}
