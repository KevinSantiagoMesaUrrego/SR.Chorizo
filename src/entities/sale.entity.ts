import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';
import { numeric } from './numeric.transformer';
import { User } from './user.entity';
import { SaleItem } from './sale-item.entity';

export enum SaleStatus {
  COMPLETADA = 'COMPLETADA',
  ANULADA = 'ANULADA',
}

export enum PaymentMethod {
  EFECTIVO = 'EFECTIVO',
  TARJETA = 'TARJETA',
  TRANSFERENCIA = 'TRANSFERENCIA',
}

/** MER: VENTAS */
@Entity('ventas')
export class Sale {
  /**
   * UUID generado al cobrar (HU02): evita registros duplicados.
   * El MER lo tenía como columna única aparte de un id bigint; aquí es la llave primaria.
   */
  @PrimaryColumn('uuid')
  id: string;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'usuario_id' })
  usuario: User;

  @Column({ name: 'total_venta', type: 'decimal', precision: 12, scale: 2, transformer: numeric })
  total: number;

  /** Añadido sobre el MER: forma de pago del registro interno. */
  @Column({ name: 'metodo_pago', type: 'simple-enum', enum: PaymentMethod, default: PaymentMethod.EFECTIVO })
  metodoPago: PaymentMethod;

  /** Añadido sobre el MER: HU03 exige marcar la venta como completada. */
  @Column({ type: 'simple-enum', enum: SaleStatus, default: SaleStatus.COMPLETADA })
  estado: SaleStatus;

  @OneToMany(() => SaleItem, (i) => i.sale, { cascade: true, eager: true })
  items: SaleItem[];

  @CreateDateColumn({ name: 'fecha_hora' })
  createdAt: Date;
}
