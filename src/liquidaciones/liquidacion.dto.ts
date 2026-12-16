import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ModoCalculo, TipoConcepto } from './liquidacion.enums';

export class ConceptoAplicadoDto {
  @IsUUID()
  conceptoId: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  valor?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  litros?: number;

  @IsOptional()
  @IsNumber()
  @Type(() => Number)
  precioLitro?: number;
}

export class CalcularLiquidacionDto {
  @IsUUID()
  choferId: string;

  @IsInt()
  @Min(2000)
  @Max(2100)
  @Type(() => Number)
  anio: number;

  @IsInt()
  @Min(1)
  @Max(12)
  @Type(() => Number)
  mes: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConceptoAplicadoDto)
  conceptos?: ConceptoAplicadoDto[];
}

export class ActualizarConceptosDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConceptoAplicadoDto)
  conceptos: ConceptoAplicadoDto[];
}

export class AnularLiquidacionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  motivo: string;
}

export class CreateConceptoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  nombre: string;

  @IsEnum(TipoConcepto)
  tipo: TipoConcepto;

  @IsEnum(ModoCalculo)
  modoCalculo: ModoCalculo;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateConceptoDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  nombre?: string;

  @IsOptional()
  @IsEnum(TipoConcepto)
  tipo?: TipoConcepto;

  @IsOptional()
  @IsEnum(ModoCalculo)
  modoCalculo?: ModoCalculo;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
