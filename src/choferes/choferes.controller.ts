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
import { ChoferesService } from './choferes.service';
import { CreateChoferDto, UpdateChoferDto } from './chofer.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('choferes')
@Protegido()
export class ChoferesController {
  constructor(private service: ChoferesService) {}

  @RequiereAcciones('Crear Chofer')
  @Post()
  create(@Body() dto: CreateChoferDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones(
    'Ver Choferes',
    'Crear Chofer',
    'Editar Chofer',
    'Eliminar Chofer',
    'Ver Viajes',
    'Registrar Viaje',
    'Editar Viaje',
    'Ver Reportes',
    'Ver Liquidaciones',
    'Calcular Sueldos',
  )
  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @RequiereAcciones(
    'Ver Choferes',
    'Crear Chofer',
    'Editar Chofer',
    'Eliminar Chofer',
    'Ver Viajes',
    'Registrar Viaje',
    'Editar Viaje',
    'Ver Reportes',
    'Ver Liquidaciones',
    'Calcular Sueldos',
  )
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Chofer')
  @Put(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateChoferDto) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Eliminar Chofer')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
