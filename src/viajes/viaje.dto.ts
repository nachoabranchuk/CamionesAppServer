import {
  IsString,
  IsUUID,
  IsNumber,
  IsOptional,
  IsEnum,
  Min,
  MaxLength,
  IsDateString,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { EstadoViaje } from './estado-viaje.enum';

/** Asegura que fecha llegue siempre como string YYYY-MM-DD al servicio (evita Date por enableImplicitConversion) */
function toFechaString(value: unknown): string | undefined {
  if (value == null) return undefined;
  if (typeof value === 'string') return value.trim() || undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  return String(value).trim() || undefined;
}

export class CreateViajeDto {
  @Transform(({ value }) => toFechaString(value))
  @IsDateString()
  fecha: string;

  @IsString()
  @MaxLength(255)
  origen: string;

  @IsString()
  @MaxLength(255)
  destino: string;

  @IsUUID()
  choferId: string;

  @IsUUID()
  camionId: string;

  @IsUUID()
  tipoCargaId: string;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  kilometrosEstimados: number;

  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  pesoEstimado: number;

  @IsNumber()
  @Min(0)
  @Type(() => Number)
  valor: number;
}

export class UpdateViajeDto {
  @IsOptional()
  @Transform(({ value }) => toFechaString(value))
  @IsDateString()
  fecha?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  origen?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  destino?: string;

  @IsOptional()
  @IsUUID()
  choferId?: string;

  @IsOptional()
  @IsUUID()
  camionId?: string;

  @IsOptional()
  @IsUUID()
  tipoCargaId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  kilometrosEstimados?: number;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  pesoEstimado?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  valor?: number;

  @IsOptional()
  @IsEnum(EstadoViaje)
  estado?: EstadoViaje;
}

export class FinalizarViajeDto {
  @IsNumber()
  @Min(0.01)
  @Type(() => Number)
  pesoFinal: number;
}
