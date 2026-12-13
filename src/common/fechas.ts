import { Logger } from '@nestjs/common';

const log = new Logger('Fechas');
let avisado = false;

/**
 * Zona horaria de la sede. Si la instalación de Node no conoce la zona
 * (builds de Node sin ICU completo), Intl lanza RangeError; en ese caso se usa
 * la zona del sistema para no tumbar la página.
 */
export function businessTz(): string {
  const tz = process.env.BUSINESS_TZ ?? 'America/El_Salvador';
  try {
    new Intl.DateTimeFormat('es-SV', { timeZone: tz }).format(new Date());
    return tz;
  } catch {
    if (!avisado) {
      avisado = true;
      log.warn(`Tu Node no reconoce la zona horaria "${tz}"; se usará la zona del sistema.`);
    }
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
}

/** Date válida o null (SQLite puede devolver la fecha como texto). */
export function toDate(d: unknown): Date | null {
  if (d instanceof Date) return isNaN(d.getTime()) ? null : d;
  if (typeof d === 'string' || typeof d === 'number') {
    const x = new Date(d);
    return isNaN(x.getTime()) ? null : x;
  }
  return null;
}

/** Fecha calendario (YYYY-MM-DD) en la zona de la sede. */
export function fmtDay(d: unknown): string {
  const x = toDate(d);
  return x ? x.toLocaleDateString('en-CA', { timeZone: businessTz() }) : '';
}

export function fmtTime(d: unknown): string {
  const x = toDate(d);
  return x ? x.toLocaleTimeString('es-SV', { timeZone: businessTz() }) : '';
}

export function fmtDateTime(d: unknown): string {
  const x = toDate(d);
  return x ? x.toLocaleString('es-SV', { timeZone: businessTz() }) : '';
}
