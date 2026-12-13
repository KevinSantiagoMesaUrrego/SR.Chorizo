import { mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { EventsModule } from './events/events.module';
import { CommonModule } from './common/db-mutex';
import { SeedModule } from './seed/seed.module';
import { WebModule } from './web/web.module';
import { AppController } from './app.controller';
import { ENTITIES } from './entities';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // Modelo: base SQLite en un archivo (data/chorizon.sqlite) que el proyecto crea solo.
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => {
        const location = cfg.get<string>('DB_PATH') ?? join(process.cwd(), 'data', 'chorizon.sqlite');
        mkdirSync(dirname(location), { recursive: true });
        return {
          type: 'sqljs',
          location,
          autoSave: true,
          entities: ENTITIES,
          synchronize: cfg.get('DB_SYNC', 'true') === 'true',
        };
      },
    }),

    CommonModule,
    EventsModule,
    UsersModule,
    AuthModule,
    ProductsModule,
    InventoryModule,
    SalesModule,
    DashboardModule,
    SeedModule,

    // Vistas + controladores de páginas (MVC)
    WebModule,
  ],
  controllers: [AppController], // GET /api -> estado de la API JSON
})
export class AppModule {}
