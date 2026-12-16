import { Controller, Get, Query } from '@nestjs/common';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';
import { ReportesService } from './reportes.service';
import { ReportesFiltersDto } from './dto/reportes-filters.dto';

@Controller('reportes')
@Protegido()
export class ReportesController {
  constructor(private service: ReportesService) {}

  @Get('dashboard')
  @RequiereAcciones('Ver Reportes')
  getDashboard() {
    return this.service.getDashboard();
  }

  @Get('kpis')
  @RequiereAcciones('Ver Reportes')
  getKpis(@Query() filters: ReportesFiltersDto) {
    return this.service.getKpis(filters);
  }

  @Get('facturacion-mensual')
  @RequiereAcciones('Ver Reportes')
  getFacturacionMensual(@Query() filters: ReportesFiltersDto) {
    return this.service.getFacturacionMensual(filters);
  }

  @Get('viajes-por-estado')
  @RequiereAcciones('Ver Reportes')
  getViajesPorEstado(@Query() filters: ReportesFiltersDto) {
    return this.service.getViajesPorEstado(filters);
  }

  @Get('facturacion-por-chofer')
  @RequiereAcciones('Ver Reportes')
  getFacturacionPorChofer(@Query() filters: ReportesFiltersDto) {
    return this.service.getFacturacionPorChofer(filters);
  }

  @Get('viajes-por-tipo-carga')
  @RequiereAcciones('Ver Reportes')
  getViajesPorTipoCarga(@Query() filters: ReportesFiltersDto) {
    return this.service.getViajesPorTipoCarga(filters);
  }

  @Get('rendimiento-km')
  @RequiereAcciones('Ver Reportes')
  getRendimientoKm(@Query() filters: ReportesFiltersDto) {
    return this.service.getRendimientoKm(filters);
  }

  @Get('costo-sueldos')
  @RequiereAcciones('Ver Reportes')
  getCostoSueldos(@Query('anio') anio?: string) {
    return this.service.getCostoSueldos(
      anio ? Number(anio) : new Date().getFullYear(),
    );
  }

  @Get('sueldos-por-chofer')
  @RequiereAcciones('Ver Reportes')
  getSueldosPorChofer(
    @Query('anio') anio?: string,
    @Query('mes') mes?: string,
  ) {
    return this.service.getSueldosPorChofer(
      anio ? Number(anio) : new Date().getFullYear(),
      mes ? Number(mes) : undefined,
    );
  }
}
