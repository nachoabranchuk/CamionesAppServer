import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Grupo } from './grupos.entity';
import { Formulario } from '../formulario/formulario.entity';
import { GrupoPermiso } from './grupo-permiso.entity';
import { GruposService } from './grupos.service';
import { GruposController } from './grupos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Grupo, GrupoPermiso, Formulario]),
  ],
  controllers: [GruposController],
  providers: [GruposService],
  exports: [GruposService],
})
export class GruposModule {}
