import {
  IsString,
  IsBoolean,
  IsOptional,
  IsUUID,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

export class CreateCamionDto {
  @IsString()
  @MaxLength(20)
  patente: string;

  @IsInt()
  @Min(1900)
  @Max(2100)
  anio: number;

  @IsString()
  @MaxLength(255)
  modelo: string;

  @IsUUID()
  marcaId: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateCamionDto {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  patente?: string;

  @IsOptional()
  @IsInt()
  @Min(1900)
  @Max(2100)
  anio?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  modelo?: string;

  @IsOptional()
  @IsUUID()
  marcaId?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
