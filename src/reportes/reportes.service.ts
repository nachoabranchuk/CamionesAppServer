import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Viaje } from '../viajes/viaje.entity';
import { EstadoViaje } from '../viajes/estado-viaje.enum';
import type { ReportesFiltersDto } from './dto/reportes-filters.dto';

function defaultDateRange(): { fechaDesde: string; fechaHasta: string } {
  const now = new Date();
  const hasta = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const desde = new Date(hasta);
  desde.setMonth(desde.getMonth() - 6);
  return {
    fechaDesde: desde.toISOString().slice(0, 10),
    fechaHasta: hasta.toISOString().slice(0, 10),
  };
}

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

  private applyFilters(
    qb: ReturnType<Repository<Viaje>['createQueryBuilder']>,
    filters: ReportesFiltersDto,
  ) {
    const { fechaDesde, fechaHasta, choferId, estado, tipoCargaId } = filters;
    const def = defaultDateRange();
    const desde = fechaDesde ?? def.fechaDesde;
    const hasta = fechaHasta ?? def.fechaHasta;

    qb.andWhere('v.fecha >= :fechaDesde', { fechaDesde: desde });
    qb.andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta });
    if (choferId) qb.andWhere('v.choferId = :choferId', { choferId });
    if (estado) qb.andWhere('v.estado = :estado', { estado });
    if (tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId });
  }

  async getKpis(filters: ReportesFiltersDto) {
    const def = defaultDateRange();
    const desde = filters.fechaDesde ?? def.fechaDesde;
    const hasta = filters.fechaHasta ?? def.fechaHasta;

    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .where('v.fecha >= :fechaDesde', { fechaDesde: desde })
      .andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta });
    if (filters.choferId) qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    if (filters.estado) qb.andWhere('v.estado = :estado', { estado: filters.estado });
    if (filters.tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId: filters.tipoCargaId });

    const [countResult, sumResult] = await Promise.all([
      qb.clone().select('COUNT(v.id)', 'total').getRawOne<{ total: string }>(),
      qb
        .clone()
        .andWhere('v.estado = :estadoFin', { estadoFin: EstadoViaje.FINALIZADO })
        .select(
          'COALESCE(SUM(v.valorTotal), 0)',
          'totalFacturado',
        )
        .addSelect('COALESCE(SUM(v.kilometrosEstimados), 0)', 'kilometrosTotales')
        .addSelect('COALESCE(SUM(COALESCE(v.pesoFinal, v.pesoEstimado)), 0)', 'pesoTotal')
        .getRawOne<{ totalFacturado: string; kilometrosTotales: string; pesoTotal: string }>(),
    ]);

    const totalViajes = Number(countResult?.total ?? 0);
    const totalFacturado = Number(sumResult?.totalFacturado ?? 0);
    const kilometrosTotales = Number(sumResult?.kilometrosTotales ?? 0);
    const pesoTotal = Number(sumResult?.pesoTotal ?? 0);
    const promedioPorViaje = totalViajes > 0 ? totalFacturado / totalViajes : 0;

    return {
      totalFacturado,
      totalViajes,
      promedioPorViaje: Math.round(promedioPorViaje * 100) / 100,
      kilometrosTotales,
      pesoTotal,
    };
  }

  async getFacturacionMensual(filters: ReportesFiltersDto) {
    const def = defaultDateRange();
    const desde = filters.fechaDesde ?? def.fechaDesde;
    const hasta = filters.fechaHasta ?? def.fechaHasta;

    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .select("DATE_FORMAT(v.fecha, '%Y-%m')", 'mes')
      .addSelect('COALESCE(SUM(v.valorTotal), 0)', 'total')
      .where('v.estado = :estado', { estado: EstadoViaje.FINALIZADO })
      .andWhere('v.fecha >= :fechaDesde', { fechaDesde: desde })
      .andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta })
      .groupBy("DATE_FORMAT(v.fecha, '%Y-%m')")
      .orderBy('mes', 'ASC');

    if (filters.choferId) qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    if (filters.tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId: filters.tipoCargaId });

    const rows = await qb.getRawMany<{ mes: string; total: string }>();
    return rows.map((r) => ({ mes: r.mes, total: Number(r.total) }));
  }

  async getViajesPorEstado(filters: ReportesFiltersDto) {
    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .select('v.estado', 'estado')
      .addSelect('COUNT(v.id)', 'cantidad');
    this.applyFilters(qb, filters);
    qb.groupBy('v.estado');

    const rows = await qb.getRawMany<{ estado: string; cantidad: string }>();
    const estados = Object.values(EstadoViaje);
    return estados.map((e) => ({
      estado: e,
      cantidad: Number(rows.find((r) => r.estado === e)?.cantidad ?? 0),
    }));
  }

  async getFacturacionPorChofer(filters: ReportesFiltersDto) {
    const def = defaultDateRange();
    const desde = filters.fechaDesde ?? def.fechaDesde;
    const hasta = filters.fechaHasta ?? def.fechaHasta;

    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .innerJoin('v.chofer', 'c')
      .select("CONCAT(c.nombre, ' ', c.apellido)", 'chofer')
      .addSelect('COALESCE(SUM(v.valorTotal), 0)', 'total')
      .where('v.estado = :estado', { estado: EstadoViaje.FINALIZADO })
      .andWhere('v.fecha >= :fechaDesde', { fechaDesde: desde })
      .andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta })
      .groupBy('v.choferId')
      .addGroupBy('c.nombre')
      .addGroupBy('c.apellido')
      .orderBy('total', 'DESC');

    if (filters.choferId) qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    if (filters.tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId: filters.tipoCargaId });

    const rows = await qb.getRawMany<{ chofer: string; total: string }>();
    return rows.map((r) => ({ chofer: r.chofer, total: Number(r.total) }));
  }

  async getViajesPorTipoCarga(filters: ReportesFiltersDto) {
    const def = defaultDateRange();
    const desde = filters.fechaDesde ?? def.fechaDesde;
    const hasta = filters.fechaHasta ?? def.fechaHasta;

    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .innerJoin('v.tipoCarga', 't')
      .select('t.nombre', 'tipoCarga')
      .addSelect('COUNT(v.id)', 'cantidad')
      .where('v.fecha >= :fechaDesde', { fechaDesde: desde })
      .andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta })
      .groupBy('v.tipoCargaId')
      .addGroupBy('t.nombre')
      .orderBy('cantidad', 'DESC');

    if (filters.choferId) qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    if (filters.estado) qb.andWhere('v.estado = :estado', { estado: filters.estado });
    if (filters.tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId: filters.tipoCargaId });

    const rows = await qb.getRawMany<{ tipoCarga: string; cantidad: string }>();
    return rows.map((r) => ({ tipoCarga: r.tipoCarga, cantidad: Number(r.cantidad) }));
  }

  async getRendimientoKm(filters: ReportesFiltersDto) {
    const def = defaultDateRange();
    const desde = filters.fechaDesde ?? def.fechaDesde;
    const hasta = filters.fechaHasta ?? def.fechaHasta;

    const qb = this.viajeRepo
      .createQueryBuilder('v')
      .select('COALESCE(SUM(v.valorTotal), 0)', 'sumValor')
      .addSelect('COALESCE(SUM(v.kilometrosEstimados), 0)', 'sumKm')
      .where('v.estado = :estado', { estado: EstadoViaje.FINALIZADO })
      .andWhere('v.fecha >= :fechaDesde', { fechaDesde: desde })
      .andWhere('v.fecha <= :fechaHasta', { fechaHasta: hasta });

    if (filters.choferId) qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    if (filters.tipoCargaId) qb.andWhere('v.tipoCargaId = :tipoCargaId', { tipoCargaId: filters.tipoCargaId });

    const r = await qb.getRawOne<{ sumValor: string; sumKm: string }>();
    const sumValor = Number(r?.sumValor ?? 0);
    const sumKm = Number(r?.sumKm ?? 0);
    const valorPorKm = sumKm > 0 ? sumValor / sumKm : 0;
    return { valorPorKm: Math.round(valorPorKm * 100) / 100 };
  }

  /**
   * Reporte de Trabajo de Diploma: cuánto se paga en sueldos frente a lo que se factura, mes a mes.
   * Sueldos = neto de liquidaciones CONFIRMADAS o PAGADAS. Facturado = viajes FINALIZADOS.
   */
  async getCostoSueldos(anio: number) {
    const [facturado, sueldos] = await Promise.all([
      this.viajeRepo.manager.query<Array<{ mes: number; total: string }>>(
        `SELECT MONTH(fecha) AS mes, COALESCE(SUM(valorTotal),0) AS total
         FROM viaje WHERE estado = 'FINALIZADO' AND deletedAt IS NULL AND YEAR(fecha) = ?
         GROUP BY MONTH(fecha)`,
        [anio],
      ),
      this.viajeRepo.manager.query<
        Array<{
          mes: number;
          neto: string;
          descuentos: string;
          liquidaciones: string;
        }>
      >(
        `SELECT mes, COALESCE(SUM(neto),0) AS neto, COALESCE(SUM(totalDescuentos),0) AS descuentos,
                COUNT(*) AS liquidaciones
         FROM liquidacion WHERE estado IN ('CONFIRMADA','PAGADA') AND anio = ?
         GROUP BY mes`,
        [anio],
      ),
    ]);
    const nombres = [
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Jul',
      'Ago',
      'Sep',
      'Oct',
      'Nov',
      'Dic',
    ];
    const meses = nombres.map((nombre, i) => {
      const f = Number(
        facturado.find((x) => Number(x.mes) === i + 1)?.total ?? 0,
      );
      const s = sueldos.find((x) => Number(x.mes) === i + 1);
      const neto = Number(s?.neto ?? 0);
      return {
        mes: i + 1,
        nombre,
        facturado: Math.round(f * 100) / 100,
        sueldos: Math.round(neto * 100) / 100,
        descuentos: Math.round(Number(s?.descuentos ?? 0) * 100) / 100,
        margen: Math.round((f - neto) * 100) / 100,
        incidencia: f > 0 ? Math.round((neto / f) * 10000) / 100 : 0,
        liquidaciones: Number(s?.liquidaciones ?? 0),
      };
    });
    const totalFacturado = meses.reduce((a, m) => a + m.facturado, 0);
    const totalSueldos = meses.reduce((a, m) => a + m.sueldos, 0);
    return {
      anio,
      meses,
      totalFacturado: Math.round(totalFacturado * 100) / 100,
      totalSueldos: Math.round(totalSueldos * 100) / 100,
      incidenciaAnual:
        totalFacturado > 0
          ? Math.round((totalSueldos / totalFacturado) * 10000) / 100
          : 0,
    };
  }

  /** Sueldos por chofer en un año (y opcionalmente un mes): viajes, facturado, bruto, descuentos y neto */
  async getSueldosPorChofer(anio: number, mes?: number) {
    const params: Array<number> = [anio];
    let filtroMes = '';
    if (mes) {
      filtroMes = 'AND l.mes = ?';
      params.push(mes);
    }
    const filas = await this.viajeRepo.manager.query<
      Array<{
        choferId: string;
        chofer: string;
        viajes: string;
        facturado: string;
      }>
    >(
      `SELECT c.id AS choferId, CONCAT(c.apellido, ', ', c.nombre) AS chofer,
              COUNT(DISTINCT lv.viajeId) AS viajes,
              COALESCE(SUM(lv.valorViaje),0) AS facturado
       FROM liquidacion l
       JOIN chofer c ON c.id = l.choferId
       LEFT JOIN liquidacion_viaje lv ON lv.liquidacionId = l.id
       WHERE l.estado IN ('CONFIRMADA','PAGADA') AND l.anio = ? ${filtroMes}
       GROUP BY c.id, c.apellido, c.nombre`,
      params,
    );
    const totales = await this.viajeRepo.manager.query<
      Array<{
        choferId: string;
        bruto: string;
        adicionales: string;
        descuentos: string;
        neto: string;
      }>
    >(
      `SELECT l.choferId, SUM(l.bruto) AS bruto, SUM(l.totalAdicionales) AS adicionales,
              SUM(l.totalDescuentos) AS descuentos, SUM(l.neto) AS neto
       FROM liquidacion l
       WHERE l.estado IN ('CONFIRMADA','PAGADA') AND l.anio = ? ${filtroMes}
       GROUP BY l.choferId`,
      params,
    );
    return filas
      .map((f) => {
        const t = totales.find((x) => x.choferId === f.choferId);
        return {
          chofer: f.chofer,
          viajes: Number(f.viajes),
          facturado: Number(f.facturado),
          bruto: Number(t?.bruto ?? 0),
          adicionales: Number(t?.adicionales ?? 0),
          descuentos: Number(t?.descuentos ?? 0),
          neto: Number(t?.neto ?? 0),
        };
      })
      .sort((a, b) => b.neto - a.neto);
  }
}
