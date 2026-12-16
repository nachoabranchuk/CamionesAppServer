import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Liquidacion } from './liquidacion.entity';
import { LiquidacionViaje } from './liquidacion-viaje.entity';
import { LiquidacionConcepto } from './liquidacion-concepto.entity';
import { Concepto } from './concepto.entity';
import { LiquidacionesService } from './liquidaciones.service';
import { LiquidacionesController } from './liquidaciones.controller';
import { CalculadoraConceptos } from './estrategias/calculadora-conceptos';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Liquidacion,
      LiquidacionViaje,
      LiquidacionConcepto,
      Concepto,
    ]),
  ],
  controllers: [LiquidacionesController],
  providers: [LiquidacionesService, CalculadoraConceptos],
  exports: [LiquidacionesService],
})
export class LiquidacionesModule {}
