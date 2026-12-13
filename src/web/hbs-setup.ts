import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { fmtDateTime } from '../common/fechas';

// hbs no trae tipos; se carga con require.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const hbs = require('hbs');

/** Parciales y helpers disponibles en todas las plantillas (.hbs). */
export function registerHbs(viewsDir: string) {
  // Registro síncrono: hbs.registerPartials() lee el disco de forma asíncrona y la
  // primera página podría renderizarse antes de que los parciales existan.
  const dir = join(viewsDir, 'partials');
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.hbs')) continue;
    hbs.registerPartial(file.replace(/\.hbs$/, ''), readFileSync(join(dir, file), 'utf8'));
  }

  hbs.registerHelper('money', (n: number) =>
    new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(Number(n) || 0),
  );
  hbs.registerHelper('num', (n: number) =>
    new Intl.NumberFormat('es-SV', { maximumFractionDigits: 3 }).format(Number(n) || 0),
  );
  hbs.registerHelper('datetime', (d: string | Date) => fmtDateTime(d));
  hbs.registerHelper('rol', (r: string) => String(r ?? '').replace('_', ' ').toLowerCase());

  /** Iniciales de respaldo para fichas de producto e insumo sin foto asignada. */
  hbs.registerHelper('iniciales', (texto: string) =>
    String(texto ?? '')
      .split(/\s+/)
      .filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p))
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || '·',
  );

  const norm = (s: string) =>
    String(s ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

  /** Imagen libre de derechos en /public/img para productos del menú. */
  hbs.registerHelper('fotoProducto', (nombre: string) => {
    const n = norm(nombre);
    if (n.includes('picada')) return '/img/picada-chorizon.jpg';
    if (n.includes('chorizo') && n.includes('arepa')) return '/img/chorizo-arepa.jpg';
    if (n.includes('empanada')) return '/img/empanada-papa.jpg';
    if (n.includes('gaseosa') || n.includes('bebida') || n.includes('refresco') || n.includes('soda')) {
      return '/img/gaseosa.jpg';
    }
    if (n.includes('chorizo')) return '/img/chorizo-arepa.jpg';
    if (n.includes('arepa')) return '/img/insumo-arepa.jpg';
    if (n.includes('papa')) return '/img/insumo-papa-criolla.jpg';
    if (n.includes('aguacate')) return '/img/insumo-aguacate.jpg';
    if (n.includes('queso')) return '/img/insumo-queso.jpg';
    return '';
  });

  /** Imagen libre de derechos en /public/img para insumos del inventario. */
  hbs.registerHelper('fotoInsumo', (nombre: string) => {
    const n = norm(nombre);
    if (n.includes('masa')) return '/img/insumo-masa.jpg';
    if (n.includes('chorizo')) return '/img/insumo-chorizo.jpg';
    if (n.includes('arepa')) return '/img/insumo-arepa.jpg';
    if (n.includes('papa')) return '/img/insumo-papa-criolla.jpg';
    if (n.includes('aguacate')) return '/img/insumo-aguacate.jpg';
    if (n.includes('queso')) return '/img/insumo-queso.jpg';
    if (n.includes('gaseosa') || n.includes('bebida') || n.includes('refresco') || n.includes('soda')) {
      return '/img/gaseosa.jpg';
    }
    if (n.includes('empanada')) return '/img/empanada-papa.jpg';
    return '';
  });

  /** Porcentaje de stock sobre el mínimo, acotado a 100, para la barra de nivel. */
  hbs.registerHelper('pct', (actual: number, minimo: number) => {
    const m = Number(minimo) || 0;
    const a = Number(actual) || 0;
    if (m <= 0) return 100;
    return Math.max(4, Math.min(100, Math.round((a / (m * 2)) * 100)));
  });
}
