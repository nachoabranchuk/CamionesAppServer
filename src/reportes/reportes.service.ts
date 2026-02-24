import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Viaje } from '../viajes/viaje.entity';
import { EstadoViaje } from '../viajes/estado-viaje.enum';

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(Viaje)
    private viajeRepo: Repository<Viaje>,
  ) {}

  async getDashboard() {
    const [totalViajes, totalFacturado, enCurso, pendientes, cancelados] =
      await Promise.all([
        this.viajeRepo.count(),
        this.viajeRepo
          .createQueryBuilder('v')
          .select('COALESCE(SUM(v.valorTotal), 0)', 'sum')
          .where('v.estado = :estado', { estado: EstadoViaje.FINALIZADO })
          .getRawOne<{ sum: string }>()
          .then((r) => Number(r?.sum ?? 0)),
        this.viajeRepo.count({ where: { estado: EstadoViaje.EN_CURSO } }),
        this.viajeRepo.count({ where: { estado: EstadoViaje.PENDIENTE } }),
        this.viajeRepo.count({ where: { estado: EstadoViaje.CANCELADO } }),
      ]);

    return {
      totalViajes,
      totalFacturado,
      viajesEnCurso: enCurso,
      viajesPendientes: pendientes,
      viajesCancelados: cancelados,
    };
  }
}
