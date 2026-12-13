import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';
import { MovementType, PaymentMethod } from '../entities';
import { ManualMovementType } from '../inventory/inventory.dto';

export class LoginFormDto {
  @IsString() username: string;
  @IsString() password: string;
}

export class CobrarFormDto {
  @IsUUID() saleId: string;
  /** JSON con [{productId, cantidad}] armado por el carrito de la vista. */
  @IsString() items: string;
  @IsEnum(PaymentMethod) metodoPago: PaymentMethod;
}

export class MovimientoFormDto {
  @IsUUID() insumoId: string;
  @IsIn([MovementType.ENTRADA, MovementType.MERMA]) tipo: ManualMovementType;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @IsPositive() cantidad: number;
  @IsOptional() @IsString() nota?: string;
}

/** Alta de insumo desde la pantalla de inventario. */
export class InsumoFormDto {
  @IsString() @MinLength(2) nombre: string;
  @IsString() @MinLength(1) unidad: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) stock: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) stockMinimo: number;
}

/** Alta de producto con su receta, desde la pantalla de productos. */
export class ProductoFormDto {
  @IsString() @MinLength(2) nombre: string;
  @IsOptional() @IsString() categoria?: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) precio: number;
  /** JSON con [{insumoId, cantidad}] armado por las filas de la vista. */
  @IsString() receta: string;
}
