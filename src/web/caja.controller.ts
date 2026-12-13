import { randomUUID } from 'crypto';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Render,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProductsService } from '../products/products.service';
import { SalesService } from '../sales/sales.service';
import { CobrarFormDto } from './web.dto';
import { parseJsonField, viewCtx } from './view.util';
import { ViewExceptionFilter } from './view-exception.filter';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const money = (n: number) => new Intl.NumberFormat('es-SV', { style: 'currency', currency: 'USD' }).format(n);

/** Punto de venta (HU02 + HU03). */
@Controller('caja')
@UseGuards(JwtAuthGuard)
@UseFilters(ViewExceptionFilter)
export class CajaController {
  constructor(private readonly products: ProductsService, private readonly sales: SalesService) {}

  @Get()
  @Render('caja')
  async view(@Req() req: any) {
    const lista = await this.products.findAll();
    // UUID de esta venta: va en el formulario, así reenviarlo no duplica el cobro.
    const saleId = randomUUID();

    return viewCtx(req, '/caja', {
      saleId,
      ordenCorta: saleId.slice(0, 4).toUpperCase(),
      categorias: [...new Set(lista.map((p) => p.categoria).filter(Boolean))].sort(),
      productos: lista.map((p, i) => ({
        id: p.id,
        nombre: p.nombre,
        categoria: p.categoria ?? '',
        precio: p.precio,
        tono: (i % 6) + 1, // variedad de color en las fichas, como el prototipo
      })),
    });
  }

  @Post('cobrar')
  async cobrar(@Body() dto: CobrarFormDto, @Req() req: any, @Res() res: Response) {
    let filas: any[];
    try {
      filas = parseJsonField(dto.items, 'El pedido no se pudo leer');
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }
    if (!filas.length) throw new BadRequestException('El pedido está vacío');

    const items = filas.map((i: any) => ({ productId: String(i?.productId), cantidad: Number(i?.cantidad) }));
    if (items.some((i) => !UUID.test(i.productId) || !Number.isInteger(i.cantidad) || i.cantidad <= 0)) {
      throw new BadRequestException('El pedido tiene líneas inválidas');
    }

    const sale: any = await this.sales.create({ id: dto.saleId, items, metodoPago: dto.metodoPago }, req.user.id);
    const msg = sale.duplicada ? 'Esa venta ya estaba registrada' : `Venta registrada · ${money(sale.total)}`;
    res.redirect(`/caja?ok=${encodeURIComponent(msg)}`);
  }
}
