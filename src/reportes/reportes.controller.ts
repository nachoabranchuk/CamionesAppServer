import { Controller, Get, Query } from '@nestjs/common';
import { ReportesService } from './reportes.service';
import { ReportesFiltersDto } from './dto/reportes-filters.dto';

@Controller('reportes')
export class ReportesController {
  constructor(private service: ReportesService) {}

  @Get('dashboard')
  getDashboard() {
    return this.service.getDashboard();
  }

  @Get('kpis')
  getKpis(@Query() filters: ReportesFiltersDto) {
    return this.service.getKpis(filters);
  }

  @Get('facturacion-mensual')
  getFacturacionMensual(@Query() filters: ReportesFiltersDto) {
    return this.service.getFacturacionMensual(filters);
  }

  @Get('viajes-por-estado')
  getViajesPorEstado(@Query() filters: ReportesFiltersDto) {
    return this.service.getViajesPorEstado(filters);
  }

  @Get('facturacion-por-chofer')
  getFacturacionPorChofer(@Query() filters: ReportesFiltersDto) {
    return this.service.getFacturacionPorChofer(filters);
  }

  @Get('viajes-por-tipo-carga')
  getViajesPorTipoCarga(@Query() filters: ReportesFiltersDto) {
    return this.service.getViajesPorTipoCarga(filters);
  }

  @Get('rendimiento-km')
  getRendimientoKm(@Query() filters: ReportesFiltersDto) {
    return this.service.getRendimientoKm(filters);
  }
}
