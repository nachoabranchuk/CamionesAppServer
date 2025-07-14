import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CamionService } from './camion.service';
// import { UsersController } from './user.controller';
import { Camion } from './camion.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Camion])],
  providers: [CamionService],
  // controllers: [UsersController],
})
export class CamionModule {}