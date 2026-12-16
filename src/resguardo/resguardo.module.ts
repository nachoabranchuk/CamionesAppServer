import { Module } from '@nestjs/common';
import { ResguardoService } from './resguardo.service';
import { ResguardoController } from './resguardo.controller';

@Module({
  controllers: [ResguardoController],
  providers: [ResguardoService],
})
export class ResguardoModule {}
