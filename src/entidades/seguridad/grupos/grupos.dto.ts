import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/** Una acción puntual de un formulario asignada al grupo */
export class PermisoDto {
  @IsInt()
  formularioId: number;

  @IsInt()
  accionId: number;
}

export class CreateGrupoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  nombre: string;

  @IsOptional()
  @IsBoolean()
  estaActivo?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermisoDto)
  permisos?: PermisoDto[];
}

export class UpdateGrupoDto extends CreateGrupoDto {}

export interface GrupoResponseDto {
  id: number;
  nombre: string;
  estaActivo: boolean;
  /** Formularios en los que el grupo tiene al menos una acción */
  formularios: Array<{ id: number; nombre: string; completo: boolean }>;
  permisos: Array<{
    formularioId: number;
    formulario: string;
    accionId: number;
    accion: string;
  }>;
}
