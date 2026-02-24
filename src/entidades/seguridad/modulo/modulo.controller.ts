import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UseGuards } from '@nestjs/common';
import { ModuloService } from './modulo.service';
import { ModuloResponseDto } from './modulo.dto';

@Controller('modulos')
@UseGuards(AuthGuard('jwt'))
export class ModuloController {
  constructor(private readonly moduloService: ModuloService) {}

  @Get()
  async findAll(): Promise<ModuloResponseDto[]> {
    return this.moduloService.findAll();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ModuloResponseDto> {
    return this.moduloService.findOne(id);
  }
}
