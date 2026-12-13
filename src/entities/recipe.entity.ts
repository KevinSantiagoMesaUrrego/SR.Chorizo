import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { numeric } from './numeric.transformer';
import { Product } from './product.entity';
import { Insumo } from './insumo.entity';

/**
 * MER: RECETAS. Cuánto insumo consume una unidad de producto (HU03).
 * El MER usa llave primaria compuesta (producto_id, insumo_id); aquí es un id propio
 * más una restricción de unicidad sobre ese mismo par, que impide duplicados igual.
 */
@Entity('recetas')
@Unique(['product', 'insumo'])
export class Recipe {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Product, (p) => p.receta, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'producto_id' })
  product: Product;

  @ManyToOne(() => Insumo, { eager: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'insumo_id' })
  insumo: Insumo;

  @Column({ name: 'cantidad_requerida', type: 'decimal', precision: 14, scale: 3, transformer: numeric })
  cantidad: number;
}
