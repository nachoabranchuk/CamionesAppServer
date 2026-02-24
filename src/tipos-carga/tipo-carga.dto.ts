import { IsString, IsBoolean, IsOptional, IsEnum, MaxLength } from 'class-validator';
import { UnidadMedida } from './tipo-carga.entity';

export class CreateTipoCargaDto {
  @IsString()
  @MaxLength(255)
  nombre: string;

  @IsEnum(UnidadMedida)
  unidadMedida: UnidadMedida;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateTipoCargaDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombre?: string;

  @IsOptional()
  @IsEnum(UnidadMedida)
  unidadMedida?: UnidadMedida;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
