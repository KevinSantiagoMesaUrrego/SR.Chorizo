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

  /** Iniciales para las fichas de producto e insumo, que en el prototipo llevan foto. */
  hbs.registerHelper('iniciales', (texto: string) =>
    String(texto ?? '')
      .split(/\s+/)
      .filter((p) => p.length > 2 || /^[A-ZÁÉÍÓÚÑ]/.test(p))
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || '·',
  );

  /** Porcentaje de stock sobre el mínimo, acotado a 100, para la barra de nivel. */
  hbs.registerHelper('pct', (actual: number, minimo: number) => {
    const m = Number(minimo) || 0;
    const a = Number(actual) || 0;
    if (m <= 0) return 100;
    return Math.max(4, Math.min(100, Math.round((a / (m * 2)) * 100)));
  });
}
