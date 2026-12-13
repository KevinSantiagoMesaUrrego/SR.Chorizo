import { Controller, Get, MessageEvent, Sse, UseGuards } from '@nestjs/common';
import { interval, map, merge, Observable } from 'rxjs';
import { Role } from '../entities';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { EventsService } from '../events/events.service';
import { InventoryService } from '../inventory/inventory.service';
import { DashboardService } from './dashboard.service';

@Controller('api/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GERENTE)
export class DashboardController {
  constructor(
    private readonly service: DashboardService,
    private readonly inventory: InventoryService,
    private readonly events: EventsService,
  ) {}

  @Get('summary')
  summary() {
    return this.service.summary();
  }

  @Get('sales')
  async sales() {
    const list = await this.service.todaySales();
    return list.map((s) => ({
      id: s.id,
      total: s.total,
      metodoPago: s.metodoPago,
      cajero: s.usuario?.nombre,
      createdAt: s.createdAt,
      items: s.items.map((i) => ({ producto: i.product?.nombre, cantidad: i.cantidad, subtotal: i.subtotal })),
    }));
  }

  @Get('stock')
  stock() {
    return this.inventory.listStock();
  }

  /**
   * Tiempo real (HU05, < 5 s): Server-Sent Events.
   * Uso en el front: new EventSource(`/api/dashboard/stream?token=${jwt}`)
   * Eventos: `sale.created`, `inventory.changed` y `ping` (keep-alive cada 20 s).
   */
  @Sse('stream')
  stream(): Observable<MessageEvent> {
    const domain = this.events.stream().pipe(map((e) => ({ type: e.type, data: e.data } as MessageEvent)));
    const ping = interval(20_000).pipe(map(() => ({ type: 'ping', data: { t: Date.now() } } as MessageEvent)));
    return merge(domain, ping);
  }
}
