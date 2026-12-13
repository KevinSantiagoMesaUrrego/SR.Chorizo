import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { numeric } from './numeric.transformer';
import { Sale } from './sale.entity';
import { Product } from './product.entity';

/** MER: DETALLE_VENTAS */
@Entity('detalle_ventas')
export class SaleItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Sale, (s) => s.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'venta_id' })
  sale: Sale;

  @ManyToOne(() => Product, { eager: true })
  @JoinColumn({ name: 'producto_id' })
  product: Product;

  @Column({ name: 'cantidad_vendida', type: 'int' })
  cantidad: number;

  /** Precio unitario al momento de la venta (histórico). */
  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2, transformer: numeric })
  precioUnitario: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: numeric })
  subtotal: number;
}
