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

@Controller('viajes')
export class ViajesController {
  constructor(private service: ViajesService) {}

  @Post()
  create(@Body() dto: CreateViajeDto) {
    return this.service.create(dto);
  }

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

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateViajeDto,
  ) {
    return this.service.update(id, dto);
  }

  @Put(':id/finalizar')
  finalizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: FinalizarViajeDto,
  ) {
    return this.service.finalizar(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
