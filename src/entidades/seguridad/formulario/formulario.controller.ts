import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { FormularioService } from './formulario.service';
import {
  CreateFormularioDto,
  UpdateFormularioDto,
  FormularioResponseDto,
} from './formulario.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../decorators/acciones.decorator';

@Controller('formularios')
@Protegido()
export class FormularioController {
  constructor(private readonly formularioService: FormularioService) {}

  @RequiereAcciones('Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Eliminar Formulario', 'Crear Grupo', 'Editar Grupo', 'Ver Grupos')
  @Get()
  async findAll(): Promise<FormularioResponseDto[]> {
    return this.formularioService.findAll();
  }

  @RequiereAcciones('Ver Formularios', 'Crear Formulario', 'Editar Formulario', 'Eliminar Formulario', 'Crear Grupo', 'Editar Grupo', 'Ver Grupos')
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FormularioResponseDto> {
    return this.formularioService.findOne(id);
  }

  @RequiereAcciones('Crear Formulario')
  @Post()
  async create(
    @Body() createFormularioDto: CreateFormularioDto,
  ): Promise<FormularioResponseDto> {
    return this.formularioService.create(createFormularioDto);
  }

  @RequiereAcciones('Editar Formulario')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateFormularioDto: UpdateFormularioDto,
  ): Promise<FormularioResponseDto> {
    return this.formularioService.update(id, updateFormularioDto);
  }

  @RequiereAcciones('Eliminar Formulario')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.formularioService.remove(id);
  }
}
