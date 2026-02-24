import {
  IsString,
  IsBoolean,
  IsOptional,
  IsEmail,
  MaxLength,
} from 'class-validator';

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
  @IsBoolean()
  activo?: boolean;
}
