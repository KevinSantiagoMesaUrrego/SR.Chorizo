import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Insumo, Product, Recipe, Role, User } from '../entities';

type InsumoSeed = [nombre: string, unidad: string, stock: number, stockMinimo: number];
type ProductSeed = { nombre: string; categoria: string; precio: number; receta: [string, number][] };

const INSUMOS: InsumoSeed[] = [
  ['Chorizo', 'unidad', 200, 30],
  ['Arepa', 'unidad', 150, 25],
  ['Papa criolla', 'g', 20000, 3000],
  ['Aguacate', 'g', 8000, 1500],
  ['Queso', 'g', 10000, 2000],
  ['Gaseosa', 'unidad', 120, 20],
  ['Masa de empanada', 'unidad', 180, 40],
];

const PRODUCTOS: ProductSeed[] = [
  { nombre: 'Chorizo con arepa', categoria: 'Platos', precio: 4.5, receta: [['Chorizo', 1], ['Arepa', 1], ['Queso', 30]] },
  { nombre: 'Picada Sr. Chorizón', categoria: 'Platos', precio: 9.75, receta: [['Chorizo', 2], ['Papa criolla', 200], ['Aguacate', 80]] },
  { nombre: 'Empanada de papa', categoria: 'Entradas', precio: 1.25, receta: [['Masa de empanada', 1], ['Papa criolla', 60]] },
  { nombre: 'Gaseosa', categoria: 'Bebidas', precio: 1.5, receta: [['Gaseosa', 1]] },
];

/**
 * Datos de ejemplo. Los usuarios se crean solo la primera vez; los insumos y productos
 * se completan en cada arranque, así que agregar algo a las listas de arriba basta para
 * que aparezca sin borrar la base. Se desactiva con AUTO_SEED=false.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly log = new Logger('Seed');

  constructor(private readonly ds: DataSource, private readonly cfg: ConfigService) {}

  async onApplicationBootstrap() {
    if (this.cfg.get('AUTO_SEED', 'true') !== 'true') return;
    await this.seedUsuarios();
    const insumos = await this.seedInsumos();
    await this.seedProductos(insumos);
  }

  private async seedUsuarios() {
    const users = this.ds.getRepository(User);
    if ((await users.count()) > 0) return;

    const passwordHash = await bcrypt.hash('Chorizon2026*', 10);
    await users.save([
      users.create({ username: 'gerente', nombre: 'Gerencia Colombia', role: Role.GERENTE, passwordHash }),
      users.create({ username: 'jefe', nombre: 'Jefe de Turno', role: Role.JEFE_TURNO, passwordHash }),
      users.create({ username: 'cajero', nombre: 'Cajero El Salvador', role: Role.CAJERO, passwordHash }),
    ]);
    this.log.log('Usuarios creados: gerente / jefe / cajero  (clave: Chorizon2026*)');
  }

  /** Crea los insumos que falten; nunca toca el stock de los que ya existen. */
  private async seedInsumos() {
    const repo = this.ds.getRepository(Insumo);
    const mapa: Record<string, Insumo> = {};
    for (const [nombre, unidad, stock, stockMinimo] of INSUMOS) {
      const existente = await repo.findOne({ where: { nombre } });
      if (existente) {
        mapa[nombre] = existente;
        continue;
      }
      mapa[nombre] = await repo.save(repo.create({ nombre, unidad, stock, stockMinimo }));
      this.log.log(`Insumo agregado: ${nombre}`);
    }
    return mapa;
  }

  /** Crea los productos que falten con su receta; no modifica los que ya existen. */
  private async seedProductos(insumos: Record<string, Insumo>) {
    const repo = this.ds.getRepository(Product);
    for (const c of PRODUCTOS) {
      if (await repo.findOne({ where: { nombre: c.nombre } })) continue;
      const p = repo.create({ nombre: c.nombre, categoria: c.categoria, precio: c.precio });
      p.receta = c.receta.map(([n, cantidad]) => Object.assign(new Recipe(), { insumo: insumos[n], cantidad }));
      await repo.save(p);
      this.log.log(`Producto agregado: ${c.nombre}`);
    }
  }
}
