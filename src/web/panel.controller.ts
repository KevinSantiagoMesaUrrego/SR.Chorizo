import { Controller, Get, Render, Req, Res, UseFilters, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { fmtTime } from '../common/fechas';
import { DashboardService } from '../dashboard/dashboard.service';
import { Role } from '../entities';
import { InventoryService } from '../inventory/inventory.service';
import { viewCtx } from './view.util';
import { ViewExceptionFilter } from './view-exception.filter';

/** Panel administrativo (HU05 + HU06). Se refresca en vivo con el stream SSE de la API. */
@Controller('panel')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GERENTE)
@UseFilters(ViewExceptionFilter)
export class PanelController {
  constructor(private readonly dashboard: DashboardService, private readonly inventory: InventoryService) {}

  private async data() {
    const [summary, ventas, stock] = await Promise.all([
      this.dashboard.summary(),
      this.dashboard.todaySales(),
      this.inventory.listStock(),
    ]);
    return {
      summary,
      stock,
      criticos: stock.filter((i) => i.critico).length,
      ventas: ventas.map((s) => ({
        hora: fmtTime(s.createdAt),
        detalle: (s.items ?? []).map((i) => `${i.cantidad}× ${i.product?.nombre ?? ''}`).join(', '),
        cajero: s.usuario?.nombre ?? '',
        metodoPago: s.metodoPago,
        total: s.total,
      })),
    };
  }

  @Get()
  @Render('panel')
  async view(@Req() req: any) {
    return viewCtx(req, '/panel', await this.data());
  }

  /** Fragmento HTML (sin layout) que el panel pide cuando llega un evento en vivo. */
  @Get('parcial')
  async parcial(@Res() res: Response) {
    res.render('partials/panel-body', { ...(await this.data()), layout: false });
  }
}
