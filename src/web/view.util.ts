import { businessTz } from '../common/fechas';
import { Role } from '../entities';

/** Página de inicio de cada rol. */
export const HOME: Record<string, string> = {
  [Role.CAJERO]: '/caja',
  [Role.JEFE_TURNO]: '/caja',
  [Role.GERENTE]: '/panel',
};

/** Bajada de la marca en la barra lateral, como en el prototipo. */
const SUBTITULO: Record<string, string> = {
  [Role.CAJERO]: 'POS Express',
  [Role.JEFE_TURNO]: 'Operación de turno',
  [Role.GERENTE]: 'Gerencia & Analytics',
};

const ICONOS = {
  panel:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
  caja:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="1.5"/><path d="M5 10v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9"/><path d="M10 14h4"/></svg>',
  inventario:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8l9 5 9-5Z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/></svg>',
  productos:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a4 4 0 0 1 4 4v1h2.2a1 1 0 0 1 1 1.1l-1 10A2 2 0 0 1 16.2 21H7.8a2 2 0 0 1-2-1.9l-1-10A1 1 0 0 1 5.8 8H8V7a4 4 0 0 1 4-4Z"/><path d="M9 11.5h6"/></svg>',
};

const LINKS: Record<string, { href: string; label: string; icon: string }[]> = {
  [Role.CAJERO]: [{ href: '/caja', label: 'Punto de venta', icon: ICONOS.caja }],
  [Role.JEFE_TURNO]: [
    { href: '/caja', label: 'Punto de venta', icon: ICONOS.caja },
    { href: '/inventario', label: 'Inventario & Stock', icon: ICONOS.inventario },
  ],
  [Role.GERENTE]: [
    { href: '/panel', label: 'Dashboard general', icon: ICONOS.panel },
    { href: '/caja', label: 'Punto de venta', icon: ICONOS.caja },
    { href: '/inventario', label: 'Inventario & Stock', icon: ICONOS.inventario },
    { href: '/productos', label: 'Productos & Recetas', icon: ICONOS.productos },
  ],
};

const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** Contexto común de las vistas: usuario, menú lateral y mensajes (?ok= / ?err=). */
export function viewCtx(req: any, path: string, extra: Record<string, unknown> = {}) {
  const user = req.user;
  return {
    user,
    esGerente: user?.role === Role.GERENTE,
    subtitulo: SUBTITULO[user?.role] ?? '',
    sede: process.env.SEDE ?? 'Sede San Salvador',
    tz: businessTz(),
    links: (LINKS[user?.role] ?? []).map((l) => ({ ...l, active: l.href === path })),
    ok: str(req.query?.ok),
    err: str(req.query?.err),
    ...extra,
  };
}

export const flash = (req: any) => ({ ok: str(req.query?.ok), err: str(req.query?.err) });

/** Lee el JSON que arma un formulario con filas dinámicas (receta, pedido). */
export function parseJsonField(raw: string, error: string): any[] {
  let datos: unknown;
  try {
    datos = JSON.parse(raw);
  } catch {
    throw new Error(error);
  }
  if (!Array.isArray(datos)) throw new Error(error);
  return datos;
}
