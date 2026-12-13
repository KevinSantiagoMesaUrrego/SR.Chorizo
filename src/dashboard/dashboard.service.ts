import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository } from 'typeorm';
import { businessTz, fmtDay } from '../common/fechas';
import { Sale, SaleStatus } from '../entities';

@Injectable()
export class DashboardService {
  constructor(@InjectRepository(Sale) private readonly sales: Repository<Sale>) {}

  /** HU05: ventas completadas "de hoy" en hora de la sede. */
  async todaySales() {
    // Ventana de 36 h cubre cualquier huso; luego se filtra por día local.
    const since = new Date(Date.now() - 36 * 3600 * 1000);
    const recent = await this.sales.find({
      where: { estado: SaleStatus.COMPLETADA, createdAt: MoreThanOrEqual(since) },
      order: { createdAt: 'DESC' },
    });
    const hoy = fmtDay(new Date());
    return recent.filter((s) => fmtDay(s.createdAt) === hoy);
  }

  /** HU05: ingresos totales y cantidad de ventas del día. */
  async summary() {
    const list = await this.todaySales();
    const ingresos = Math.round(list.reduce((acc, s) => acc + Number(s.total || 0), 0) * 100) / 100;
    const ventas = list.length;
    return {
      fecha: fmtDay(new Date()),
      zonaHoraria: businessTz(),
      ingresos,
      ventas,
      ticketPromedio: ventas ? Math.round((ingresos / ventas) * 100) / 100 : 0,
    };
  }
}
