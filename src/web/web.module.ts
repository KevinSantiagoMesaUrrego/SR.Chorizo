import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { DashboardModule } from '../dashboard/dashboard.module';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductsModule } from '../products/products.module';
import { SalesModule } from '../sales/sales.module';
import { CajaController } from './caja.controller';
import { InventarioController } from './inventario.controller';
import { PanelController } from './panel.controller';
import { ProductosController } from './productos.controller';
import { WebController } from './web.controller';

/** Capa "Vista + Controlador" del MVC: páginas renderizadas en el servidor. */
@Module({
  imports: [AuthModule, ProductsModule, InventoryModule, SalesModule, DashboardModule],
  controllers: [WebController, CajaController, InventarioController, ProductosController, PanelController],
})
export class WebModule {}
