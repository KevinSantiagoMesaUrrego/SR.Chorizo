import { IsIn, IsNumber, IsOptional, IsPositive, IsString, IsUUID, Min } from 'class-validator';
import { MovementType } from '../entities';

/** HU04: solo se permiten movimientos manuales de entrada o merma. */
export type ManualMovementType = MovementType.ENTRADA | MovementType.MERMA;

export class CreateMovementDto {
  @IsUUID() insumoId: string;

  @IsIn([MovementType.ENTRADA, MovementType.MERMA], { message: 'tipo debe ser ENTRADA o MERMA' })
  tipo: ManualMovementType;

  @IsNumber({ maxDecimalPlaces: 3 }) @IsPositive() cantidad: number;

  /** Proveedor (entrada) o motivo del daño (merma). */
  @IsOptional() @IsString() nota?: string;
}

export class CreateInsumoDto {
  @IsString() nombre: string;
  @IsString() unidad: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) stock?: number;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) stockMinimo?: number;
}

export class UpdateInsumoDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() unidad?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) stockMinimo?: number;
}
