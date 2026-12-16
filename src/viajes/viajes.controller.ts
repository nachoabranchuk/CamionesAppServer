import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ViajesService } from './viajes.service';
import { EstadoViaje } from './estado-viaje.enum';
import { CreateViajeDto, UpdateViajeDto, FinalizarViajeDto } from './viaje.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('viajes')
@Protegido()
export class ViajesController {
  constructor(private service: ViajesService) {}

  @RequiereAcciones('Registrar Viaje')
  @Post()
  create(@Body() dto: CreateViajeDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones('Ver Viajes', 'Registrar Viaje', 'Editar Viaje', 'Finalizar Viaje', 'Eliminar Viaje')
  @Get()
  findAll(
    @Query('fechaDesde') fechaDesde?: string,
    @Query('fechaHasta') fechaHasta?: string,
    @Query('choferId') choferId?: string,
    @Query('estado') estado?: EstadoViaje,
    @Query('origen') origen?: string,
    @Query('destino') destino?: string,
  ) {
    return this.service.findAll({
      fechaDesde,
      fechaHasta,
      choferId,
      estado,
      origen,
      destino,
    });
  }

  @RequiereAcciones('Ver Viajes', 'Registrar Viaje', 'Editar Viaje', 'Finalizar Viaje', 'Eliminar Viaje')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Viaje')
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateViajeDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Editar Viaje')
  @Put(':id/iniciar')
  iniciar(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.iniciar(id);
  }

  @RequiereAcciones('Editar Viaje')
  @Put(':id/cancelar')
  cancelar(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.cancelar(id);
  }

  @RequiereAcciones('Finalizar Viaje')
  @Put(':id/finalizar')
  finalizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinalizarViajeDto,
  ) {
    return this.service.finalizar(id, dto);
  }

  @RequiereAcciones('Eliminar Viaje')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
