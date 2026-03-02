import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RequiereAcciones } from '../entidades/seguridad/decorators/acciones.decorator';
import { ReportesService } from './reportes.service';
import { ReportesFiltersDto } from './dto/reportes-filters.dto';

@Controller('reportes')
@UseGuards(AuthGuard('jwt'))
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
}
