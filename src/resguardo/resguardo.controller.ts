import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { IsString } from 'class-validator';
import { ResguardoService } from './resguardo.service';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';
import { UsuarioActual } from '../entidades/seguridad/decorators/usuario-actual.decorator';
import { User } from '../entidades/seguridad/users/users.entity';

class RestaurarDto {
  @IsString()
  archivo: string;
}

@Controller('resguardo')
@Protegido()
export class ResguardoController {
  constructor(private service: ResguardoService) {}

  @RequiereAcciones('Realizar Resguardo', 'Restaurar Resguardo')
  @Get()
  listar() {
    return this.service.listar();
  }

  @RequiereAcciones('Realizar Resguardo')
  @Post()
  resguardar(@UsuarioActual() user: User) {
    return this.service.resguardar(user);
  }

  @RequiereAcciones('Restaurar Resguardo')
  @Post('restaurar')
  restaurar(@Body() dto: RestaurarDto, @UsuarioActual() user: User) {
    return this.service.restaurar(dto.archivo, user);
  }

  @RequiereAcciones('Realizar Resguardo')
  @Get(':archivo/descargar')
  descargar(@Param('archivo') archivo: string, @Res() res: Response) {
    res.download(this.service.rutaDescarga(archivo), archivo);
  }
}
