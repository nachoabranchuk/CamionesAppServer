import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Acciones } from './acciones.entity';
import { Formulario } from '../formulario/formulario.entity';
import { AccionesService } from './acciones.service';
import { AccionesController } from './acciones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Acciones, Formulario]),
  ],
  controllers: [AccionesController],
  providers: [AccionesService],
  exports: [AccionesService],
})
export class AccionesModule {}
