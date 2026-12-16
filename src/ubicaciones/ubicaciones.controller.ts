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
import { UbicacionesService } from './ubicaciones.service';
import { CreateUbicacionDto, UpdateUbicacionDto } from './ubicacion.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('ubicaciones')
@Protegido()
export class UbicacionesController {
  constructor(private service: UbicacionesService) {}

  @RequiereAcciones('Crear Ubicacion')
  @Post()
  create(@Body() dto: CreateUbicacionDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones('Ver Ubicaciones', 'Crear Ubicacion', 'Editar Ubicacion', 'Eliminar Ubicacion', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @RequiereAcciones('Ver Ubicaciones', 'Crear Ubicacion', 'Editar Ubicacion', 'Eliminar Ubicacion', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Ubicacion')
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUbicacionDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Eliminar Ubicacion')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
