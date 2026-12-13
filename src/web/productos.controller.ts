import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Render,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../entities';
import { InventoryService } from '../inventory/inventory.service';
import { ProductsService } from '../products/products.service';
import { ProductoFormDto } from './web.dto';
import { parseJsonField, viewCtx } from './view.util';
import { ViewExceptionFilter } from './view-exception.filter';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Alta y baja de productos con su receta: lo que alimenta los botones del POS (HU02, HU03). */
@Controller('productos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GERENTE)
@UseFilters(ViewExceptionFilter)
export class ProductosController {
  constructor(private readonly products: ProductsService, private readonly inventory: InventoryService) {}

  @Get()
  @Render('productos')
  async view(@Req() req: any) {
    const [lista, insumos, categorias] = await Promise.all([
      this.products.findAll(false),
      this.inventory.listStock(),
      this.products.categorias(),
    ]);
    return viewCtx(req, '/productos', {
      insumos,
      categorias,
      hayInsumos: insumos.length > 0,
      productos: lista.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        categoria: p.categoria,
        precio: p.precio,
        activo: p.activo,
        receta: (p.receta ?? [])
          .map((r) => `${r.cantidad} ${r.insumo?.unidad ?? ''} de ${r.insumo?.nombre ?? ''}`.trim())
          .join(' · '),
      })),
    });
  }

  @Post()
  async crear(@Body() dto: ProductoFormDto, @Res() res: Response) {
    let filas: any[];
    try {
      filas = parseJsonField(dto.receta, 'La receta no se pudo leer');
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }

    const receta = filas.map((r: any) => ({ insumoId: String(r?.insumoId), cantidad: Number(r?.cantidad) }));
    if (receta.some((r) => !UUID.test(r.insumoId) || !(r.cantidad > 0))) {
      throw new BadRequestException('Cada línea de la receta necesita un insumo y una cantidad mayor que cero');
    }

    const p = await this.products.create({
      nombre: dto.nombre.trim(),
      categoria: dto.categoria?.trim() || undefined,
      precio: dto.precio,
      receta,
    });

    const aviso = receta.length
      ? `Producto "${p.nombre}" creado con ${receta.length} insumo(s) en su receta`
      : `Producto "${p.nombre}" creado sin receta: no descontará inventario al venderse`;
    res.redirect(`/productos?ok=${encodeURIComponent(aviso)}`);
  }

  @Post(':id/activar')
  async activar(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const p = await this.products.setActivo(id, true);
    res.redirect(`/productos?ok=${encodeURIComponent(`"${p.nombre}" vuelve al catálogo de la caja`)}`);
  }

  @Post(':id/desactivar')
  async desactivar(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const p = await this.products.setActivo(id, false);
    res.redirect(`/productos?ok=${encodeURIComponent(`"${p.nombre}" ya no aparece en la caja`)}`);
  }
}
