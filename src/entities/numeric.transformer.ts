import { ValueTransformer } from 'typeorm';

/** Postgres devuelve DECIMAL como string; lo convertimos a number. */
export const numeric: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v === null || v === undefined ? v : parseFloat(v)),
};
