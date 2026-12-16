import { IsString, IsBoolean, IsOptional, MaxLength } from 'class-validator';

export class CreateUbicacionDto {
  @IsString()
  @MaxLength(255)
  nombre: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  provincia?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

export class UpdateUbicacionDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  provincia?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
