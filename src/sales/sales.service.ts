import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, In, Repository } from 'typeorm';
import {
  Insumo,
  InventoryMovement,
  MovementType,
  PaymentMethod,
  Product,
  Sale,
  SaleItem,
  SaleStatus,
} from '../entities';
import { DbMutex } from '../common/db-mutex';
import { EventsService } from '../events/events.service';
import { withCritical } from '../inventory/inventory.service';
import { CreateSaleDto } from './sales.dto';

const round = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(Sale) private readonly sales: Repository<Sale>,
    private readonly dataSource: DataSource,
    private readonly events: EventsService,
    private readonly mutex: DbMutex,
  ) {}

  /**
   * HU02 + HU03: registra la venta, genera UUID, lee las recetas y descuenta los insumos
   * en UNA transacción. Si falta stock, no se registra nada. La venta queda COMPLETADA
   * solo si el descuento se aplicó correctamente.
   */
  create(dto: CreateSaleDto, userId: string) {
    // Una venta a la vez: evita que dos cobros simultáneos se pisen el stock.
    return this.mutex.run(() => this.createUnlocked(dto, userId));
  }

  private async createUnlocked(dto: CreateSaleDto, userId: string) {
    const saleId = dto.id ?? randomUUID();

    // Idempotencia: la misma venta reenviada no se duplica ni descuenta de nuevo.
    const existing = await this.sales.findOne({ where: { id: saleId } });
    if (existing) return { ...existing, duplicada: true };

    // Agrupar líneas repetidas del mismo producto
    const qtyByProduct = new Map<string, number>();
    for (const it of dto.items) {
      qtyByProduct.set(it.productId, (qtyByProduct.get(it.productId) ?? 0) + it.cantidad);
    }

    let saved: Sale;
    let touched: Insumo[] = [];
    try {
      ({ sale: saved, touched } = await this.dataSource.transaction(async (em) => {
        const products = await em.find(Product, {
          where: { id: In([...qtyByProduct.keys()]) },
          relations: { receta: { insumo: true } },
        });
        if (products.length !== qtyByProduct.size) {
          throw new NotFoundException('Algún producto no existe');
        }
        const inactive = products.find((p) => !p.activo);
        if (inactive) throw new BadRequestException(`El producto "${inactive.nombre}" está inactivo`);

        // 1) Armar líneas y total
        const items: SaleItem[] = [];
        let total = 0;
        for (const p of products) {
          const cantidad = qtyByProduct.get(p.id)!;
          const subtotal = round(p.precio * cantidad, 2);
          total += subtotal;
          items.push(em.create(SaleItem, { product: p, cantidad, precioUnitario: p.precio, subtotal }));
        }
        total = round(total, 2);

        // 2) Consumo total por insumo según recetas
        const consumo = new Map<string, number>();
        for (const p of products) {
          for (const r of p.receta) {
            consumo.set(r.insumo.id, round((consumo.get(r.insumo.id) ?? 0) + r.cantidad * qtyByProduct.get(p.id)!));
          }
        }

        // 3) Bloquear insumos (orden estable para evitar deadlocks) y validar stock
        const ids = [...consumo.keys()].sort();
        const insumos = ids.length
          ? await em.find(Insumo, { where: { id: In(ids) }, order: { id: 'ASC' } })
          : [];
        const faltantes = insumos
          .filter((i) => i.stock < consumo.get(i.id)!)
          .map((i) => `${i.nombre} (necesita ${consumo.get(i.id)} ${i.unidad}, hay ${i.stock})`);
        if (faltantes.length) {
          throw new ConflictException({
            message: 'Stock insuficiente para completar la venta',
            faltantes,
          });
        }

        // 4) Descontar y dejar kardex
        const movs: InventoryMovement[] = [];
        for (const i of insumos) {
          const usado = consumo.get(i.id)!;
          i.stock = round(i.stock - usado);
          movs.push(
            em.create(InventoryMovement, {
              insumo: i,
              tipo: MovementType.VENTA,
              cantidad: usado,
              saleId,
              usuario: { id: userId } as any,
              nota: 'Consumo por receta',
            }),
          );
        }
        if (insumos.length) {
          await em.save(insumos);
          await em.save(movs);
        }

        // 5) Registrar venta completada
        const sale = await em.save(
          em.create(Sale, {
            id: saleId,
            usuario: { id: userId } as any,
            total,
            metodoPago: dto.metodoPago ?? PaymentMethod.EFECTIVO,
            estado: SaleStatus.COMPLETADA,
            items,
          }),
        );
        return { sale, touched: insumos };
      }));
    } catch (e: any) {
      // Carrera: otro request insertó el mismo UUID entre el chequeo y el insert
      if (e?.code === '23505' || String(e?.code ?? e?.message).includes('UNIQUE')) {
        const dup = await this.sales.findOne({ where: { id: saleId } });
        if (dup) return { ...dup, duplicada: true };
      }
      throw e;
    }

    const full = await this.sales.findOneOrFail({ where: { id: saleId } });
    // Tiempo real hacia el panel de Colombia (HU05)
    this.events.emit({ type: 'sale.created', data: this.toView(full) });
    if (touched.length) {
      this.events.emit({ type: 'inventory.changed', data: touched.map(withCritical) });
    }
    return { ...full, duplicada: false };
  }

  async findOne(id: string) {
    const s = await this.sales.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Venta no encontrada');
    return s;
  }

  toView(s: Sale) {
    return {
      id: s.id,
      total: s.total,
      metodoPago: s.metodoPago,
      estado: s.estado,
      cajero: s.usuario?.nombre,
      createdAt: s.createdAt,
      items: s.items.map((i) => ({
        producto: i.product?.nombre,
        cantidad: i.cantidad,
        precioUnitario: i.precioUnitario,
        subtotal: i.subtotal,
      })),
    };
  }
}
