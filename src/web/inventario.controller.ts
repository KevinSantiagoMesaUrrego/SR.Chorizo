import { Body, Controller, Get, Post, Render, Req, Res, UseFilters, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { MovementType, Role } from '../entities';
import { InventoryService } from '../inventory/inventory.service';
import { InsumoFormDto, MovimientoFormDto } from './web.dto';
import { viewCtx } from './view.util';
import { ViewExceptionFilter } from './view-exception.filter';

/** Inventario: existencias (HU06), entradas y mermas (HU04), y alta de insumos. */
@Controller('inventario')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GERENTE, Role.JEFE_TURNO)
@UseFilters(ViewExceptionFilter)
export class InventarioController {
  constructor(private readonly inventory: InventoryService) {}

  @Get()
  @Render('inventario')
  async view(@Req() req: any) {
    const [stock, movs] = await Promise.all([this.inventory.listStock(), this.inventory.listMovements(12)]);
    const criticos = stock.filter((i) => i.critico).length;
    return viewCtx(req, '/inventario', {
      stock,
      hayInsumos: stock.length > 0,
      total: stock.length,
      criticos,
      saludables: stock.length - criticos,
      movs: movs.map((m) => ({
        fecha: m.createdAt,
        insumo: m.insumo?.nombre,
        tipo: m.tipo,
        esMerma: m.tipo === MovementType.MERMA,
        cantidad: m.cantidad,
        nota: m.nota,
      })),
    });
  }

  @Post('movimientos')
  async movimiento(@Body() dto: MovimientoFormDto, @Req() req: any, @Res() res: Response) {
    const r = await this.inventory.registerMovement(
      { insumoId: dto.insumoId, tipo: dto.tipo, cantidad: dto.cantidad, nota: dto.nota || undefined },
      req.user.id,
    );
    const verbo = dto.tipo === MovementType.ENTRADA ? 'Entrada' : 'Merma';
    res.redirect(
      `/inventario?ok=${encodeURIComponent(
        `${verbo} guardada · ${r.insumo.nombre}: ${r.insumo.stock} ${r.insumo.unidad}`,
      )}`,
    );
  }

  /** Alta de insumo. Solo gerencia, igual que en la API. */
  @Post('insumos')
  @Roles(Role.GERENTE)
  async crearInsumo(@Body() dto: InsumoFormDto, @Req() req: any, @Res() res: Response) {
    const i = await this.inventory.createInsumo(
      { nombre: dto.nombre.trim(), unidad: dto.unidad.trim(), stock: dto.stock, stockMinimo: dto.stockMinimo },
      req.user.id,
    );
    res.redirect(`/inventario?ok=${encodeURIComponent(`Insumo "${i.nombre}" creado con ${i.stock} ${i.unidad}`)}`);
  }
}
