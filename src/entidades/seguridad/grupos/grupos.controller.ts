import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  Request,
} from '@nestjs/common';
import { GruposService } from './grupos.service';
import { User } from '../users/users.entity';
import {
  CreateGrupoDto,
  UpdateGrupoDto,
  GrupoResponseDto,
} from './grupos.dto';
import {
  Protegido,
  RequiereAcciones,
} from '../decorators/acciones.decorator';

@Controller('grupos')
@Protegido()
export class GruposController {
  constructor(private readonly gruposService: GruposService) {}

  @RequiereAcciones('Ver Grupos', 'Crear Grupo', 'Editar Grupo', 'Eliminar Grupo', 'Crear Usuario', 'Editar Usuario')
  @Get()
  async findAll(
    @Request() req: { user: User },
  ): Promise<GrupoResponseDto[]> {
    return this.gruposService.findAll(req.user);
  }

  @RequiereAcciones('Ver Grupos', 'Crear Grupo', 'Editar Grupo', 'Eliminar Grupo', 'Crear Usuario', 'Editar Usuario')
  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() req: { user: User },
  ): Promise<GrupoResponseDto> {
    return this.gruposService.findOne(id, req.user);
  }

  @RequiereAcciones('Crear Grupo')
  @Post()
  async create(
    @Body() createGrupoDto: CreateGrupoDto,
  ): Promise<GrupoResponseDto> {
    return this.gruposService.create(createGrupoDto);
  }

  @RequiereAcciones('Editar Grupo')
  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateGrupoDto: UpdateGrupoDto,
    @Request() req: { user: User },
  ): Promise<GrupoResponseDto> {
    return this.gruposService.update(id, updateGrupoDto, req.user);
  }

  @RequiereAcciones('Eliminar Grupo')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.gruposService.remove(id);
  }
}
