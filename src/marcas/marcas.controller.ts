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
import { MarcasService } from './marcas.service';
import { CreateMarcaDto, UpdateMarcaDto } from './marca.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';

@Controller('marcas')
@Protegido()
export class MarcasController {
  constructor(private service: MarcasService) {}

  @RequiereAcciones('Crear Marca')
  @Post()
  create(@Body() dto: CreateMarcaDto) {
    return this.service.create(dto);
  }

  @RequiereAcciones('Ver Marcas', 'Crear Marca', 'Editar Marca', 'Eliminar Marca', 'Ver Camiones', 'Crear Camion', 'Editar Camion')
  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @RequiereAcciones('Ver Marcas', 'Crear Marca', 'Editar Marca', 'Eliminar Marca', 'Ver Camiones', 'Crear Camion', 'Editar Camion')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Editar Marca')
  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMarcaDto,
  ) {
    return this.service.update(id, dto);
  }

  @RequiereAcciones('Eliminar Marca')
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
