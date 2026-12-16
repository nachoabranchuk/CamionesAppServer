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
import { CamionesService } from './camiones.service';
import { CreateCamionDto, UpdateCamionDto } from './camion.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('camiones')
@Protegido()
export class CamionesController {
  constructor(private service: CamionesService) {}

  @RequiereAcciones('Crear Camion')
  @Post()
  create(@Body() dto: CreateCamionDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones('Ver Camiones', 'Crear Camion', 'Editar Camion', 'Eliminar Camion', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @RequiereAcciones('Ver Camiones', 'Crear Camion', 'Editar Camion', 'Eliminar Camion', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Camion')
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCamionDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Eliminar Camion')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
