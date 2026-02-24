import { IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';

export class CreateMarcaDto {
  @IsString()
  @MaxLength(255)
  nombre: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateMarcaDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombre?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
