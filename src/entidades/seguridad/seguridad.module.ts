import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/users.entity';
import { Grupo } from './grupos/grupos.entity';
import { SeguridadService } from './seguridad.service';
import { AccionesGuard } from './guards/acciones.guard';

@Module({
  imports: [TypeOrmModule.forFeature([User, Grupo])],
  providers: [SeguridadService, AccionesGuard],
  exports: [SeguridadService, AccionesGuard],
})
export class SeguridadModule {}
