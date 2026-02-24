import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AccionesService } from './acciones.service';
import { AccionResponseDto, UpdateAccionDto } from './acciones.dto';

@Controller('acciones')
@UseGuards(AuthGuard('jwt'))
export class AccionesController {
  constructor(private readonly accionesService: AccionesService) {}

  @Get()
  async findAll(): Promise<AccionResponseDto[]> {
    return this.accionesService.findAll();
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AccionResponseDto> {
    return this.accionesService.findOne(id);
  }

  @Put(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAccionDto: UpdateAccionDto,
  ): Promise<AccionResponseDto> {
    return this.accionesService.update(id, updateAccionDto);
  }
}
