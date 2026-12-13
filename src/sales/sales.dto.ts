import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { PaymentMethod } from '../entities';

export class SaleItemDto {
  @IsUUID() productId: string;
  @IsInt() @IsPositive() cantidad: number;
}

export class CreateSaleDto {
  /**
   * UUID generado por el POS al cobrar (HU02). Si se reenvía la misma venta
   * (reintento por red), el servidor devuelve la ya registrada sin duplicar ni descontar dos veces.
   */
  @IsOptional() @IsUUID() id?: string;

  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => SaleItemDto)
  items: SaleItemDto[];

  @IsOptional() @IsEnum(PaymentMethod) metodoPago?: PaymentMethod;
}
