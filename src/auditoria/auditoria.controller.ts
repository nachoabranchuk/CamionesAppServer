import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { AuditoriaService } from './auditoria.service';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';
import type { TipoEventoSesion } from './auditoria.entity';

@Controller('auditoria')
@Protegido()
@RequiereAcciones('Ver Auditoria')
export class AuditoriaController {
  constructor(private service: AuditoriaService) {}

  @Get('sesiones')
  sesiones(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('usuario') usuario?: string,
    @Query('tipo') tipo?: TipoEventoSesion,
  ) {
    return this.service.sesiones({ desde, hasta, usuario, tipo });
  }

  @Get('liquidaciones')
  liquidaciones(
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('usuario') usuario?: string,
    @Query('accion') accion?: string,
  ) {
    return this.service.liquidaciones({ desde, hasta, usuario, accion });
  }

  @Get('liquidaciones/:id')
  historial(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.historialLiquidacion(id);
  }

  @Get('resguardos')
  resguardos(@Query('desde') desde?: string, @Query('hasta') hasta?: string) {
    return this.service.resguardos({ desde, hasta });
  }
}
