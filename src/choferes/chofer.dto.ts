import {
  IsString,
  IsBoolean,
  IsOptional,
  IsEmail,
  MaxLength,
  IsNumber,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateChoferDto {
  @IsString()
  @MaxLength(255)
  nombre: string;

  @IsString()
  @MaxLength(255)
  apellido: string;

  @IsString()
  @MaxLength(20)
  dni: string;

  @IsString()
  @MaxLength(50)
  telefono: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Max(100)
  @Type(() => Number)
  porcentajeComision?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateChoferDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  apellido?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  dni?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  telefono?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string | null;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Max(100)
  @Type(() => Number)
  porcentajeComision?: number;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
