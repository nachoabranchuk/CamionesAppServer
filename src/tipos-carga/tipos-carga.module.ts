import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoCarga } from './tipo-carga.entity';
import { TiposCargaService } from './tipos-carga.service';
import { TiposCargaController } from './tipos-carga.controller';

@Module({
  imports: [TypeOrmModule.forFeature([TipoCarga])],
  controllers: [TiposCargaController],
  providers: [TiposCargaService],
  exports: [TiposCargaService],
})
export class TiposCargaModule {}
