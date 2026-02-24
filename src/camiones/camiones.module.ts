import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Camion } from './camion.entity';
import { CamionesService } from './camiones.service';
import { CamionesController } from './camiones.controller';
import { MarcasModule } from '../marcas/marcas.module';

@Module({
  imports: [TypeOrmModule.forFeature([Camion]), MarcasModule],
  controllers: [CamionesController],
  providers: [CamionesService],
  exports: [CamionesService],
})
export class CamionesModule {}
