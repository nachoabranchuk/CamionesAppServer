import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { LiquidacionesService } from './liquidaciones.service';
import {
  ActualizarConceptosDto,
  AnularLiquidacionDto,
  CalcularLiquidacionDto,
  CreateConceptoDto,
  UpdateConceptoDto,
} from './liquidacion.dto';
import { EstadoLiquidacion } from './liquidacion.enums';
import {
  Protegido,
  RequiereAcciones,
} from '../entidades/seguridad/decorators/acciones.decorator';
import { UsuarioActual } from '../entidades/seguridad/decorators/usuario-actual.decorator';
import { User } from '../entidades/seguridad/users/users.entity';

const VER = [
  'Ver Liquidaciones',
  'Calcular Sueldos',
  'Confirmar Liquidacion',
  'Pagar Liquidacion',
  'Anular Liquidacion',
];

@Controller('liquidaciones')
@Protegido()
export class LiquidacionesController {
  constructor(private service: LiquidacionesService) {}

  // ---- Conceptos (antes de :id para que no choque la ruta) ----
  @RequiereAcciones(
    ...VER,
    'Ver Conceptos',
    'Crear Concepto',
    'Editar Concepto',
    'Eliminar Concepto',
  )
  @Get('conceptos')
  conceptos(@Query('activo') activo?: string) {
    return this.service.findConceptos(activo !== 'false');
  }

  @RequiereAcciones('Crear Concepto')
  @Post('conceptos')
  crearConcepto(@Body() dto: CreateConceptoDto) {
    return this.service.crearConcepto(dto);
  }

  @RequiereAcciones('Editar Concepto')
  @Put('conceptos/:id')
  actualizarConcepto(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateConceptoDto,
  ) {
    return this.service.actualizarConcepto(id, dto);
  }

  @RequiereAcciones('Eliminar Concepto')
  @Delete('conceptos/:id')
  eliminarConcepto(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.eliminarConcepto(id);
  }

  // ---- Liquidaciones ----
  @RequiereAcciones(...VER)
  @Get()
  findAll(
    @Query('anio') anio?: string,
    @Query('mes') mes?: string,
    @Query('choferId') choferId?: string,
    @Query('estado') estado?: EstadoLiquidacion,
  ) {
    return this.service.findAll({
      anio: anio ? Number(anio) : undefined,
      mes: mes ? Number(mes) : undefined,
      choferId,
      estado,
    });
  }

  /** Viajes que entrarían en la liquidación del mes */
  @RequiereAcciones('Calcular Sueldos')
  @Get('viajes-liquidables')
  viajesLiquidables(
    @Query('choferId', ParseUUIDPipe) choferId: string,
    @Query('anio') anio: string,
    @Query('mes') mes: string,
  ) {
    return this.service.viajesLiquidables(choferId, Number(anio), Number(mes));
  }

  /** Vista previa: calcula sin guardar */
  @RequiereAcciones('Calcular Sueldos')
  @Post('previsualizar')
  previsualizar(@Body() dto: CalcularLiquidacionDto) {
    return this.service.calcular(dto);
  }

  @RequiereAcciones('Calcular Sueldos')
  @Post()
  crear(@Body() dto: CalcularLiquidacionDto, @UsuarioActual() user: User) {
    return this.service.crear(dto, user);
  }

  @RequiereAcciones(...VER)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.findOne(id);
  }

  @RequiereAcciones('Calcular Sueldos')
  @Put(':id/conceptos')
  actualizarConceptos(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarConceptosDto,
    @UsuarioActual() user: User,
  ) {
    return this.service.actualizarConceptos(id, dto.conceptos, user);
  }

  @RequiereAcciones('Confirmar Liquidacion')
  @Put(':id/confirmar')
  confirmar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioActual() user: User,
  ) {
    return this.service.confirmar(id, user);
  }

  @RequiereAcciones('Pagar Liquidacion')
  @Put(':id/pagar')
  pagar(@Param('id', ParseUUIDPipe) id: string, @UsuarioActual() user: User) {
    return this.service.pagar(id, user);
  }

  @RequiereAcciones('Anular Liquidacion')
  @Put(':id/anular')
  anular(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AnularLiquidacionDto,
    @UsuarioActual() user: User,
  ) {
    return this.service.anular(id, dto.motivo, user);
  }
}
