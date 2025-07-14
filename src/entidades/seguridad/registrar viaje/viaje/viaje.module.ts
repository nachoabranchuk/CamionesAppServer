import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Viaje } from './viaje.entity';
import { ViajeService } from './viaje.service';
import { ViajeController } from './viaje.controller';
import { Detalleviaje } from '../detalleviaje/detalleviaje.entity';
import { User } from '../../users/users.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Viaje, Detalleviaje, User])],
  providers: [ViajeService],
  controllers: [ViajeController],
})
export class ViajeModule {}