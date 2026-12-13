import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../entities';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { InventoryService } from './inventory.service';
import { CreateInsumoDto, CreateMovementDto, UpdateInsumoDto } from './inventory.dto';

@Controller('api/inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  /** HU06 */
  @Get('stock')
  @Roles(Role.GERENTE, Role.JEFE_TURNO)
  stock() {
    return this.service.listStock();
  }

  @Post('insumos')
  @Roles(Role.GERENTE)
  createInsumo(@Body() dto: CreateInsumoDto, @Req() req: any) {
    return this.service.createInsumo(dto, req.user.id);
  }

  @Patch('insumos/:id')
  @Roles(Role.GERENTE)
  updateInsumo(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateInsumoDto) {
    return this.service.updateInsumo(id, dto);
  }

  /** HU04 */
  @Post('movements')
  @Roles(Role.GERENTE, Role.JEFE_TURNO)
  movement(@Body() dto: CreateMovementDto, @Req() req: any) {
    return this.service.registerMovement(dto, req.user.id);
  }

  @Get('movements')
  @Roles(Role.GERENTE, Role.JEFE_TURNO)
  movements(@Query('limit') limit?: string) {
    return this.service.listMovements(limit ? Number(limit) : 100);
  }
}
