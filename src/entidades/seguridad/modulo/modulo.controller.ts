import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ModuloService } from './modulo.service';
import { ModuloResponseDto } from './modulo.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../decorators/acciones.decorator';

@Controller('modulos')
@Protegido()
export class ModuloController {
  constructor(private readonly moduloService: ModuloService) {}

  @RequiereAcciones('Ver Modulos', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario')
  @Get()
  async findAll(): Promise<ModuloResponseDto[]> {
    return this.moduloService.findAll();
  }

  @RequiereAcciones('Ver Modulos', 'Ver Formularios', 'Crear Formulario', 'Editar Formulario')
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ModuloResponseDto> {
    return this.moduloService.findOne(id);
  }
}
