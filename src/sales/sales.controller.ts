import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SalesService } from './sales.service';
import { CreateSaleDto } from './sales.dto';

@Controller('api/sales')
@UseGuards(JwtAuthGuard)
export class SalesController {
  constructor(private readonly service: SalesService) {}

  /** HU02/HU03: cobrar. Cualquier usuario autenticado del turno puede vender. */
  @Post()
  create(@Body() dto: CreateSaleDto, @Req() req: any) {
    return this.service.create(dto, req.user.id);
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.toView(await this.service.findOne(id));
  }
}
