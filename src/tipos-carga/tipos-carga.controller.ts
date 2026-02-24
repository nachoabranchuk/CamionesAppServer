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

@Controller('tipos-carga')
export class TiposCargaController {
  constructor(private service: TiposCargaService) {}

  @Post()
  create(@Body() dto: CreateTipoCargaDto) {
    return this.service.create(dto);
  }

  @Get()
  findAll(@Query('activo') activo?: string) {
    const activoOnly = activo !== 'false';
    return this.service.findAll(activoOnly);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @Put(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTipoCargaDto,
  ) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}
