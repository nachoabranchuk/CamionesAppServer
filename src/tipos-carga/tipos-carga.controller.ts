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
import { TiposCargaService } from './tipos-carga.service';
import { CreateTipoCargaDto, UpdateTipoCargaDto } from './tipo-carga.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('tipos-carga')
@Protegido()
export class TiposCargaController {
  constructor(private service: TiposCargaService) {}

  @RequiereAcciones('Crear Tipo de Carga')
  @Post()
  create(@Body() dto: CreateTipoCargaDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones('Ver Tipos de Carga', 'Crear Tipo de Carga', 'Editar Tipo de Carga', 'Eliminar Tipo de Carga', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @RequiereAcciones('Ver Tipos de Carga', 'Crear Tipo de Carga', 'Editar Tipo de Carga', 'Eliminar Tipo de Carga', 'Ver Viajes', 'Registrar Viaje', 'Editar Viaje')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Tipo de Carga')
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoCargaDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Eliminar Tipo de Carga')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
