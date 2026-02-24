import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Viaje } from './viaje.entity';
import { Camion } from '../camiones/camion.entity';
import { Marca } from '../marcas/marca.entity';
import { ViajesService } from './viajes.service';
import { ViajesController } from './viajes.controller';
import { ChoferesModule } from '../choferes/choferes.module';
import { CamionesModule } from '../camiones/camiones.module';
import { TiposCargaModule } from '../tipos-carga/tipos-carga.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Viaje, Camion, Marca]),
    ChoferesModule,
    CamionesModule,
    TiposCargaModule,
  ],
  controllers: [ViajesController],
  providers: [ViajesService],
  exports: [ViajesService],
})
export class ViajesModule {}
