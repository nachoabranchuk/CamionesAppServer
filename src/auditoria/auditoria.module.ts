import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  AuditoriaLiquidacion,
  AuditoriaResguardo,
  AuditoriaSesion,
} from './auditoria.entity';
import { AuditoriaService } from './auditoria.service';
import { AuditoriaController } from './auditoria.controller';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      AuditoriaLiquidacion,
      AuditoriaSesion,
      AuditoriaResguardo,
    ]),
  ],
  controllers: [AuditoriaController],
  providers: [AuditoriaService],
  exports: [AuditoriaService],
})
export class AuditoriaModule {}
