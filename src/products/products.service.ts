import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { Insumo, Product, Recipe } from '../entities';
import { CreateProductDto, UpdateProductDto } from './products.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(Insumo) private readonly insumos: Repository<Insumo>,
  ) {}

  /** Catálogo para los botones del POS (HU02). */
  findAll(onlyActive = true) {
    return this.products.find({
      where: onlyActive ? { activo: true } : {},
      relations: { receta: true },
      order: { categoria: 'ASC', nombre: 'ASC' },
    });
  }

  async findOne(id: string) {
    const p = await this.products.findOne({ where: { id }, relations: { receta: true } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    return p;
  }

  /** Categorías ya usadas, para sugerirlas al crear un producto. */
  async categorias() {
    const rows = await this.products.find({ select: ['categoria'] });
    return [...new Set(rows.map((r) => r.categoria).filter(Boolean))].sort();
  }

  private async buildRecipe(items: { insumoId: string; cantidad: number }[]) {
    const ids = items.map((i) => i.insumoId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('La receta tiene el mismo insumo repetido');
    }
    const found = await this.insumos.find({ where: { id: In(ids) } });
    if (found.length !== ids.length) throw new BadRequestException('Algún insumo de la receta no existe');
    const map = new Map(found.map((i) => [i.id, i]));
    return items.map((i) => {
      const r = new Recipe();
      r.insumo = map.get(i.insumoId)!;
      r.cantidad = i.cantidad;
      return r;
    });
  }

  private async assertNombreLibre(nombre: string, exceptoId?: string) {
    const where: any = { nombre };
    if (exceptoId) where.id = Not(exceptoId);
    if (await this.products.findOne({ where })) {
      throw new ConflictException(`Ya existe un producto llamado "${nombre}"`);
    }
  }

  async create(dto: CreateProductDto) {
    await this.assertNombreLibre(dto.nombre);
    const product = this.products.create({
      nombre: dto.nombre,
      categoria: dto.categoria,
      precio: dto.precio,
    });
    product.receta = await this.buildRecipe(dto.receta ?? []);
    const saved = await this.products.save(product);
    return this.findOne(saved.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.findOne(id);
    if (dto.nombre !== undefined && dto.nombre !== product.nombre) {
      await this.assertNombreLibre(dto.nombre, id);
      product.nombre = dto.nombre;
    }
    if (dto.categoria !== undefined) product.categoria = dto.categoria;
    if (dto.precio !== undefined) product.precio = dto.precio;
    if (dto.activo !== undefined) product.activo = dto.activo;
    if (dto.receta) {
      await this.products.manager.getRepository(Recipe).delete({ product: { id } });
      product.receta = await this.buildRecipe(dto.receta);
    }
    await this.products.save(product);
    return this.findOne(id);
  }

  /** Activa o retira un producto del catálogo del POS, sin borrar su historial de ventas. */
  async setActivo(id: string, activo: boolean) {
    const product = await this.findOne(id);
    product.activo = activo;
    await this.products.save(product);
    return product;
  }
}
