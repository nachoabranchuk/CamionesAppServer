import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { AccionesService } from './acciones.service';
import { AccionResponseDto, UpdateAccionDto } from './acciones.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../decorators/acciones.decorator';

@Controller('acciones')
@Protegido()
export class AccionesController {
  constructor(private readonly accionesService: AccionesService) {}

  @RequiereAcciones('Ver Acciones', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Crear Grupo', 'Editar Grupo')
  @Get()
  async findAll(): Promise<AccionResponseDto[]> {
    return this.accionesService.findAll();
  }

  @RequiereAcciones('Ver Acciones', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Crear Grupo', 'Editar Grupo')
  @Get('predefinidas/listado')
  async getPredefinedActions(): Promise<Array<{ key: string; label: string }>> {
    return this.accionesService.getPredefinedActions();
  }

  @RequiereAcciones('Ver Acciones', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Crear Grupo', 'Editar Grupo')
  @Get('predefinidas/con-grupos')
  async getPredefinedActionsWithGrupos(): Promise<
    Array<{
      key: string;
      label: string;
      formulario: string;
      accionNombre: string;
      accionId: number;
      formularios: Array<{ id: number; nombre: string }>;
      grupos: Array<{ id: number; nombre: string }>;
      existsInDb: boolean;
      dbId?: number;
    }>
  > {
    return this.accionesService.getPredefinedActionsWithGrupos();
  }

  @RequiereAcciones('Ver Acciones', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Crear Grupo', 'Editar Grupo')
  @Get('verify-match')
  async verifyAccionesMatch(): Promise<{
    totalInDb: number;
    acciones: Array<{
      id: number;
      nombre: string;
      formularios: string[];
      key: string;
    }>;
  }> {
    return this.accionesService.verifyAccionesMatch();
  }

  @RequiereAcciones('Ver Acciones', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Crear Grupo', 'Editar Grupo')
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AccionResponseDto> {
    return this.accionesService.findOne(id);
  }

  @RequiereAcciones('Editar Formulario')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAccionDto: UpdateAccionDto,
  ): Promise<AccionResponseDto> {
    return this.accionesService.update(id, updateAccionDto);
  }
}
