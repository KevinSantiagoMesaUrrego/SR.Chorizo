import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { numeric } from './numeric.transformer';
import { Recipe } from './recipe.entity';

/** MER: PRODUCTOS */
@Entity('productos')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  nombre: string;

  /** Añadido sobre el MER: agrupa los botones del punto de venta. */
  @Column({ nullable: true })
  categoria: string;

  @Column({ name: 'precio_venta', type: 'decimal', precision: 12, scale: 2, transformer: numeric })
  precio: number;

  /** Columna "estado" del MER: true = producto a la venta. */
  @Column({ name: 'estado', default: true })
  activo: boolean;

  @OneToMany(() => Recipe, (r) => r.product, { cascade: true })
  receta: Recipe[];
}
