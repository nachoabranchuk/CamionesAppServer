import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AuditoriaLiquidacion,
  AuditoriaResguardo,
  AuditoriaSesion,
  TipoEventoSesion,
} from './auditoria.entity';

export interface FiltrosAuditoria {
  desde?: string;
  hasta?: string;
  usuario?: string;
}

@Injectable()
export class AuditoriaService {
  constructor(
    @InjectRepository(AuditoriaLiquidacion)
    private liqRepo: Repository<AuditoriaLiquidacion>,
    @InjectRepository(AuditoriaSesion)
    private sesionRepo: Repository<AuditoriaSesion>,
    @InjectRepository(AuditoriaResguardo)
    private resguardoRepo: Repository<AuditoriaResguardo>,
  ) {}

  async registrarSesion(datos: {
    tipo: TipoEventoSesion;
    correo: string;
    usuarioId?: number | null;
    ip?: string | null;
    userAgent?: string | null;
  }): Promise<void> {
    await this.sesionRepo.insert({
      tipo: datos.tipo,
      correo: datos.correo.slice(0, 255),
      usuarioId: datos.usuarioId ?? null,
      ip: datos.ip?.slice(0, 64) ?? null,
      userAgent: datos.userAgent?.slice(0, 255) ?? null,
      fecha: new Date(),
    });
  }

  async registrarResguardo(
    datos: Omit<AuditoriaResguardo, 'id' | 'fecha'>,
  ): Promise<void> {
    await this.resguardoRepo.insert({ ...datos, fecha: new Date() });
  }

  private rangoFechas(
    qb: ReturnType<Repository<AuditoriaSesion>['createQueryBuilder']>,
    alias: string,
    f: FiltrosAuditoria,
  ) {
    if (f.desde)
      qb.andWhere(`${alias}.fecha >= :desde`, { desde: `${f.desde} 00:00:00` });
    if (f.hasta)
      qb.andWhere(`${alias}.fecha <= :hasta`, { hasta: `${f.hasta} 23:59:59` });
  }

  async sesiones(f: FiltrosAuditoria & { tipo?: TipoEventoSesion }) {
    const qb = this.sesionRepo.createQueryBuilder('s');
    this.rangoFechas(qb, 's', f);
    if (f.usuario) qb.andWhere('s.correo LIKE :u', { u: `%${f.usuario}%` });
    if (f.tipo) qb.andWhere('s.tipo = :t', { t: f.tipo });
    return qb.orderBy('s.fecha', 'DESC').limit(1000).getMany();
  }

  async liquidaciones(
    f: FiltrosAuditoria & { liquidacionId?: string; accion?: string },
  ) {
    const qb = this.liqRepo.createQueryBuilder('a') as unknown as ReturnType<
      Repository<AuditoriaSesion>['createQueryBuilder']
    >;
    this.rangoFechas(qb, 'a', f);
    if (f.usuario)
      qb.andWhere('a.usuarioCorreo LIKE :u', { u: `%${f.usuario}%` });
    if (f.liquidacionId)
      qb.andWhere('a.liquidacionId = :l', { l: f.liquidacionId });
    if (f.accion) qb.andWhere('a.accion = :ac', { ac: f.accion });
    return qb
      .orderBy('a.fecha', 'DESC')
      .addOrderBy('a.id', 'DESC')
      .limit(1000)
      .getMany() as unknown as Promise<AuditoriaLiquidacion[]>;
  }

  /** Historia completa de una liquidación, de la más vieja a la más nueva */
  historialLiquidacion(liquidacionId: string) {
    return this.liqRepo.find({
      where: { liquidacionId },
      order: { fecha: 'ASC', id: 'ASC' },
    });
  }

  async resguardos(f: FiltrosAuditoria) {
    const qb = this.resguardoRepo.createQueryBuilder(
      'r',
    ) as unknown as ReturnType<
      Repository<AuditoriaSesion>['createQueryBuilder']
    >;
    this.rangoFechas(qb, 'r', f);
    return qb
      .orderBy('r.fecha', 'DESC')
      .limit(500)
      .getMany() as unknown as Promise<AuditoriaResguardo[]>;
  }
}
