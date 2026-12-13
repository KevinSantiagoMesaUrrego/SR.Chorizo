import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { IsEnum, IsString, MinLength } from 'class-validator';
import { Role } from '../entities';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UsersService } from './users.service';

class CreateUserDto {
  @IsString() @MinLength(3) username: string;
  @IsString() @MinLength(2) nombre: string;
  @IsString() @MinLength(6) password: string;
  @IsEnum(Role) role: Role;
}

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.GERENTE)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.users.create(dto);
  }
}
