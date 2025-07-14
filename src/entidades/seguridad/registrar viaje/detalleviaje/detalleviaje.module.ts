import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DetalleviajeService } from './detalleviaje.service';
// import { UsersController } from './user.controller';
import { Detalleviaje } from './detalleviaje.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Detalleviaje])],
  providers: [DetalleviajeService],
  // controllers: [UsersController],
})
export class DetalleviajeModule {}