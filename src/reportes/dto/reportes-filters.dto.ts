import { IsOptional, IsDateString, IsUUID, IsIn } from 'class-validator';

export class ReportesFiltersDto {
  @IsOptional()
  @IsDateString()
  fechaDesde?: string;

  @IsOptional()
  @IsDateString()
  fechaHasta?: string;

  @IsOptional()
  @IsUUID()
  choferId?: string;

  @IsOptional()
  @IsIn(['PENDIENTE', 'EN_CURSO', 'FINALIZADO', 'CANCELADO'])
  estado?: string;

  @IsOptional()
  @IsUUID()
  tipoCargaId?: string;
}
