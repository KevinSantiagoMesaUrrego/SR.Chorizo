import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { numeric } from './numeric.transformer';
import { Insumo } from './insumo.entity';
import { User } from './user.entity';

export enum MovementType {
  ENTRADA = 'ENTRADA', // proveedor (HU04)
  MERMA = 'MERMA', // daño/desperdicio (HU04)
  VENTA = 'VENTA', // consumo automático por receta (HU03)
}

/** MER: MOVIMIENTOS_INVENTARIO. Kardex: entradas, mermas y consumos. */
@Entity('movimientos_inventario')
export class InventoryMovement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Insumo, { eager: true })
  @JoinColumn({ name: 'insumo_id' })
  insumo: Insumo;

  @Column({ name: 'tipo_movimiento', type: 'simple-enum', enum: MovementType })
  tipo: MovementType;

  /** Siempre positiva; el signo lo define el tipo. */
  @Column({ type: 'decimal', precision: 14, scale: 3, transformer: numeric })
  cantidad: number;

  @Column({ name: 'observacion', nullable: true })
  nota: string;

  /** Añadido sobre el MER: rastrea qué venta consumió el insumo (HU03). */
  @Index()
  @Column({ name: 'venta_id', type: 'uuid', nullable: true })
  saleId: string | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'usuario_id' })
  usuario: User;

  @CreateDateColumn({ name: 'fecha_hora' })
  createdAt: Date;
}
