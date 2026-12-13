import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DbMutex } from '../common/db-mutex';
import { Insumo, InventoryMovement, MovementType } from '../entities';
import { EventsService } from '../events/events.service';
import { CreateInsumoDto, CreateMovementDto, UpdateInsumoDto } from './inventory.dto';

export type InsumoView = Insumo & { critico: boolean };

export const withCritical = (i: Insumo): InsumoView => ({ ...i, critico: i.stock <= i.stockMinimo });

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(Insumo) private readonly insumos: Repository<Insumo>,
    @InjectRepository(InventoryMovement) private readonly movements: Repository<InventoryMovement>,
    private readonly dataSource: DataSource,
    private readonly events: EventsService,
    private readonly mutex: DbMutex,
  ) {}

  /** HU06: existencias con unidad de medida y bandera de nivel crítico. */
  async listStock(): Promise<InsumoView[]> {
    const all = await this.insumos.find({ where: { activo: true }, order: { nombre: 'ASC' } });
    return all.map(withCritical);
  }

  async createInsumo(dto: CreateInsumoDto, userId: string) {
    if (await this.insumos.findOne({ where: { nombre: dto.nombre } })) {
      throw new ConflictException('Ya existe un insumo con ese nombre');
    }
    const insumo = await this.insumos.save(
      this.insumos.create({
        nombre: dto.nombre,
        unidad: dto.unidad,
        stock: 0,
        stockMinimo: dto.stockMinimo ?? 0,
      }),
    );
    if (dto.stock && dto.stock > 0) {
      await this.registerMovement(
        { insumoId: insumo.id, tipo: MovementType.ENTRADA, cantidad: dto.stock, nota: 'Stock inicial' },
        userId,
      );
    }
    return withCritical(await this.insumos.findOneOrFail({ where: { id: insumo.id } }));
  }

  async updateInsumo(id: string, dto: UpdateInsumoDto) {
    const insumo = await this.insumos.findOne({ where: { id } });
    if (!insumo) throw new NotFoundException('Insumo no encontrado');
    Object.assign(insumo, dto);
    return withCritical(await this.insumos.save(insumo));
  }

  /** HU04: entrada de proveedor o merma; suma o resta stock y deja rastro en el kardex. */
  registerMovement(dto: CreateMovementDto, userId: string) {
    return this.mutex.run(async () => {
      const result = await this.dataSource.transaction(async (em) => {
        const insumo = await em.findOne(Insumo, { where: { id: dto.insumoId } });
        if (!insumo) throw new NotFoundException('Insumo no encontrado');

        const delta = dto.tipo === MovementType.ENTRADA ? dto.cantidad : -dto.cantidad;
        const nuevo = Math.round((insumo.stock + delta) * 1000) / 1000;
        if (nuevo < 0) {
          throw new BadRequestException(
            `La merma (${dto.cantidad} ${insumo.unidad}) supera el stock disponible (${insumo.stock})`,
          );
        }
        insumo.stock = nuevo;
        await em.save(insumo);

        const mov = await em.save(
          em.create(InventoryMovement, {
            insumo,
            tipo: dto.tipo,
            cantidad: dto.cantidad,
            nota: dto.nota,
            saleId: null,
            usuario: { id: userId } as any,
          }),
        );
        return { movimiento: mov, insumo: withCritical(insumo) };
      });

      this.events.emit({ type: 'inventory.changed', data: [result.insumo] });
      return result;
    });
  }

  listMovements(limit = 100) {
    return this.movements.find({ order: { createdAt: 'DESC' }, take: Math.min(limit, 500) });
  }
}
