import { Controller, Get } from '@nestjs/common';

@Controller('api')
export class AppController {
  /** GET /api -> comprobación de que la API JSON está viva. Las páginas están en la raíz "/". */
  @Get()
  status() {
    return {
      app: 'Sr. Chorizón',
      estado: 'ok',
      paginas: ['/login', '/caja', '/inventario', '/panel'],
      api: [
        'POST /api/auth/login',
        'GET /api/products',
        'POST /api/sales',
        'GET /api/inventory/stock',
        'GET /api/dashboard/summary',
      ],
    };
  }
}
