import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class RecipeItemDto {
  @IsUUID() insumoId: string;
  @IsNumber({ maxDecimalPlaces: 3 }) @IsPositive() cantidad: number;
}

export class CreateProductDto {
  @IsString() nombre: string;
  @IsOptional() @IsString() categoria?: string;
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) precio: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RecipeItemDto)
  receta?: RecipeItemDto[];
}

export class UpdateProductDto {
  @IsOptional() @IsString() nombre?: string;
  @IsOptional() @IsString() categoria?: string;
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) precio?: number;
  @IsOptional() @IsBoolean() activo?: boolean;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => RecipeItemDto)
  receta?: RecipeItemDto[];
}
