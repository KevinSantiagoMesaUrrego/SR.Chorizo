import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { numeric } from './numeric.transformer';

/** MER: INSUMOS */
@Entity('insumos')
export class Insumo {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  nombre: string;

  /** Unidad de medida: g, ml, unidad, etc. */
  @Column({ name: 'unidad_medida' })
  unidad: string;

  @Column({ name: 'stock_actual', type: 'decimal', precision: 14, scale: 3, default: 0, transformer: numeric })
  stock: number;

  /** Añadido sobre el MER: HU06 necesita un umbral para marcar el nivel crítico. */
  @Column({ name: 'stock_minimo', type: 'decimal', precision: 14, scale: 3, default: 0, transformer: numeric })
  stockMinimo: number;

  @Column({ default: true })
  activo: boolean;
}
