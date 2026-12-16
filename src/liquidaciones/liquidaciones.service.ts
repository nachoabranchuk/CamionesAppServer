import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, IsNull, Not, Repository } from 'typeorm';
import { Liquidacion } from './liquidacion.entity';
import { LiquidacionViaje } from './liquidacion-viaje.entity';
import { LiquidacionConcepto } from './liquidacion-concepto.entity';
import { Concepto } from './concepto.entity';
import {
  EstadoLiquidacion,
  TipoConcepto,
  TOPE_DESCUENTOS,
} from './liquidacion.enums';
import { CalculadoraConceptos } from './estrategias/calculadora-conceptos';
import { redondear } from './estrategias/estrategia-calculo.interface';
import { Chofer } from '../choferes/chofer.entity';
import { Viaje } from '../viajes/viaje.entity';
import { EstadoViaje } from '../viajes/estado-viaje.enum';
import type {
  CalcularLiquidacionDto,
  ConceptoAplicadoDto,
} from './liquidacion.dto';
import { UsuarioAuditoria, conAuditoria } from '../auditoria/usuario-auditoria';

/** Resultado del cálculo, antes de guardarlo */
export interface CalculoLiquidacion {
  chofer: Chofer;
  anio: number;
  mes: number;
  porcentajeComision: number;
  viajes: Array<{ viaje: Viaje; valorViaje: number; comision: number }>;
  conceptos: Array<{
    concepto: Concepto;
    descripcion: string | null;
    valor: number | null;
    litros: number | null;
    precioLitro: number | null;
    monto: number;
  }>;
  totalViajes: number;
  bruto: number;
  totalAdicionales: number;
  totalDescuentos: number;
  neto: number;
}

const ESTADOS_VIGENTES = [
  EstadoLiquidacion.BORRADOR,
  EstadoLiquidacion.CONFIRMADA,
  EstadoLiquidacion.PAGADA,
];

@Injectable()
export class LiquidacionesService {
  constructor(
    @InjectRepository(Liquidacion)
    private repo: Repository<Liquidacion>,
    @InjectRepository(Concepto)
    private conceptoRepo: Repository<Concepto>,
    private calculadora: CalculadoraConceptos,
  ) {}

  /** Viajes FINALIZADOS del chofer en el mes que todavía no están en una liquidación vigente */
  async viajesLiquidables(
    choferId: string,
    anio: number,
    mes: number,
    excluirLiquidacionId?: string,
  ): Promise<Viaje[]> {
    const desde = `${anio}-${String(mes).padStart(2, '0')}-01`;
    const hasta = new Date(anio, mes, 0); // último día del mes
    const hastaStr = `${anio}-${String(mes).padStart(2, '0')}-${String(hasta.getDate()).padStart(2, '0')}`;
    const qb = this.repo.manager
      .getRepository(Viaje)
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.origen', 'origen')
      .leftJoinAndSelect('v.destino', 'destino')
      .leftJoinAndSelect('v.camion', 'camion')
      .where('v.choferId = :choferId', { choferId })
      .andWhere('v.estado = :estado', { estado: EstadoViaje.FINALIZADO })
      .andWhere('v.fecha BETWEEN :desde AND :hasta', { desde, hasta: hastaStr })
      .andWhere(
        `NOT EXISTS (
          SELECT 1 FROM liquidacion_viaje lv
          JOIN liquidacion l ON l.id = lv.liquidacionId
          WHERE lv.viajeId = v.id AND l.estado IN (:...vigentes)
          ${excluirLiquidacionId ? 'AND l.id <> :excluir' : ''}
        )`,
        { vigentes: ESTADOS_VIGENTES, excluir: excluirLiquidacionId },
      )
      .orderBy('v.fecha', 'ASC');
    return qb.getMany();
  }

  /** Arma el cálculo completo sin guardar nada (sirve para la vista previa) */
  async calcular(
    dto: CalcularLiquidacionDto,
    excluirLiquidacionId?: string,
  ): Promise<CalculoLiquidacion> {
    const hoy = new Date();
    if (
      dto.anio > hoy.getFullYear() ||
      (dto.anio === hoy.getFullYear() && dto.mes > hoy.getMonth() + 1)
    ) {
      throw new BadRequestException('No se puede liquidar un mes futuro');
    }
    const chofer = await this.repo.manager
      .getRepository(Chofer)
      .findOne({ where: { id: dto.choferId } });
    if (!chofer) throw new NotFoundException('Chofer no encontrado');
    const porcentaje = Number(chofer.porcentajeComision);
    if (!(porcentaje > 0 && porcentaje <= 100)) {
      throw new BadRequestException(
        'El chofer no tiene un porcentaje de comisión válido',
      );
    }

    const viajes = await this.viajesLiquidables(
      dto.choferId,
      dto.anio,
      dto.mes,
      excluirLiquidacionId,
    );
    if (!viajes.length) {
      throw new BadRequestException(
        'El chofer no tiene viajes finalizados sin liquidar en ese mes',
      );
    }

    const detalle = viajes.map((v) => {
      const valorViaje = Number(v.valorTotal);
      return {
        viaje: v,
        valorViaje,
        comision: redondear((valorViaje * porcentaje) / 100),
      };
    });
    const totalViajes = redondear(
      detalle.reduce((s, d) => s + d.valorViaje, 0),
    );
    const bruto = redondear(detalle.reduce((s, d) => s + d.comision, 0));

    const conceptos = await this.calcularConceptos(dto.conceptos ?? [], bruto);
    const totalAdicionales = redondear(
      conceptos
        .filter((c) => c.concepto.tipo === TipoConcepto.ADICIONAL)
        .reduce((s, c) => s + c.monto, 0),
    );
    const totalDescuentos = redondear(
      conceptos
        .filter((c) => c.concepto.tipo === TipoConcepto.DESCUENTO)
        .reduce((s, c) => s + c.monto, 0),
    );

    if (totalDescuentos > redondear(bruto * TOPE_DESCUENTOS)) {
      throw new BadRequestException(
        `Los descuentos ($${totalDescuentos}) superan el tope del 20% del bruto (máximo $${redondear(bruto * TOPE_DESCUENTOS)})`,
      );
    }
    const neto = redondear(bruto + totalAdicionales - totalDescuentos);
    if (neto < 0)
      throw new BadRequestException('El neto no puede ser negativo');

    return {
      chofer,
      anio: dto.anio,
      mes: dto.mes,
      porcentajeComision: porcentaje,
      viajes: detalle,
      conceptos,
      totalViajes,
      bruto,
      totalAdicionales,
      totalDescuentos,
      neto,
    };
  }

  private async calcularConceptos(items: ConceptoAplicadoDto[], bruto: number) {
    if (!items.length) return [];
    const ids = [...new Set(items.map((i) => i.conceptoId))];
    const catalogo = await this.conceptoRepo.find({ where: { id: In(ids) } });
    return items.map((item) => {
      const concepto = catalogo.find((c) => c.id === item.conceptoId);
      if (!concepto) throw new BadRequestException('Concepto no encontrado');
      if (!concepto.activo) {
        throw new BadRequestException(
          `El concepto "${concepto.nombre}" no está activo`,
        );
      }
      // Strategy: el monto lo calcula la estrategia que corresponde al modo del concepto
      const monto = this.calculadora.calcular(
        concepto.modoCalculo,
        item,
        bruto,
      );
      return {
        concepto,
        descripcion: item.descripcion?.trim() || null,
        valor: item.valor ?? null,
        litros: item.litros ?? null,
        precioLitro: item.precioLitro ?? null,
        monto,
      };
    });
  }

  private aplicarCalculo(liq: Liquidacion, c: CalculoLiquidacion) {
    liq.porcentajeComision = c.porcentajeComision;
    liq.totalViajes = c.totalViajes;
    liq.bruto = c.bruto;
    liq.totalAdicionales = c.totalAdicionales;
    liq.totalDescuentos = c.totalDescuentos;
    liq.neto = c.neto;
  }

  private async guardarDetalle(
    tx: EntityManager,
    liq: Liquidacion,
    c: CalculoLiquidacion,
  ) {
    await tx.delete(LiquidacionViaje, { liquidacion: { id: liq.id } });
    await tx.delete(LiquidacionConcepto, { liquidacion: { id: liq.id } });
    await tx.save(
      LiquidacionViaje,
      c.viajes.map((d) =>
        tx.create(LiquidacionViaje, {
          liquidacion: { id: liq.id },
          viaje: { id: d.viaje.id },
          valorViaje: d.valorViaje,
          comision: d.comision,
        }),
      ),
    );
    if (c.conceptos.length) {
      await tx.save(
        LiquidacionConcepto,
        c.conceptos.map((x) =>
          tx.create(LiquidacionConcepto, {
            liquidacion: { id: liq.id },
            concepto: { id: x.concepto.id },
            tipo: x.concepto.tipo,
            modoCalculo: x.concepto.modoCalculo,
            descripcion: x.descripcion,
            valor: x.valor,
            litros: x.litros,
            precioLitro: x.precioLitro,
            monto: x.monto,
          }),
        ),
      );
    }
  }

  async crear(
    dto: CalcularLiquidacionDto,
    usuario?: UsuarioAuditoria,
  ): Promise<Liquidacion> {
    const existente = await this.repo.findOne({
      where: {
        chofer: { id: dto.choferId },
        anio: dto.anio,
        mes: dto.mes,
        estado: In(ESTADOS_VIGENTES),
      },
    });
    if (existente) {
      throw new ConflictException(
        `El chofer ya tiene una liquidación ${existente.estado} para ${dto.mes}/${dto.anio}. Anulala para recalcular.`,
      );
    }
    const calculo = await this.calcular(dto);
    const id = await conAuditoria(this.repo.manager, usuario, async (tx) => {
      const liq = tx.create(Liquidacion, {
        chofer: { id: dto.choferId },
        anio: dto.anio,
        mes: dto.mes,
        estado: EstadoLiquidacion.BORRADOR,
      });
      this.aplicarCalculo(liq, calculo);
      const saved = await tx.save(Liquidacion, liq);
      await this.guardarDetalle(tx, saved, calculo);
      return saved.id;
    });
    return this.findOne(id);
  }

  /** Cambia adicionales/descuentos de un borrador y recalcula todo */
  async actualizarConceptos(
    id: string,
    conceptos: ConceptoAplicadoDto[],
    usuario?: UsuarioAuditoria,
  ): Promise<Liquidacion> {
    const liq = await this.findOne(id);
    if (liq.estado !== EstadoLiquidacion.BORRADOR) {
      throw new BadRequestException(
        'Solo se puede modificar una liquidación en borrador',
      );
    }
    const calculo = await this.calcular(
      { choferId: liq.chofer.id, anio: liq.anio, mes: liq.mes, conceptos },
      liq.id,
    );
    await conAuditoria(this.repo.manager, usuario, async (tx) => {
      const entidad = await tx.findOneByOrFail(Liquidacion, { id });
      this.aplicarCalculo(entidad, calculo);
      await tx.save(Liquidacion, entidad);
      await this.guardarDetalle(tx, entidad, calculo);
    });
    return this.findOne(id);
  }

  private async cambiarEstado(
    id: string,
    desde: EstadoLiquidacion[],
    hacia: EstadoLiquidacion,
    usuario?: UsuarioAuditoria,
    extra?: Partial<Liquidacion>,
  ): Promise<Liquidacion> {
    const liq = await this.repo.findOne({ where: { id } });
    if (!liq) throw new NotFoundException('Liquidación no encontrada');
    if (!desde.includes(liq.estado)) {
      throw new BadRequestException(
        `No se puede pasar de ${liq.estado} a ${hacia}`,
      );
    }
    await conAuditoria(this.repo.manager, usuario, async (tx) => {
      await tx.update(Liquidacion, { id }, { estado: hacia, ...extra });
    });
    return this.findOne(id);
  }

  confirmar(id: string, usuario?: UsuarioAuditoria) {
    return this.cambiarEstado(
      id,
      [EstadoLiquidacion.BORRADOR],
      EstadoLiquidacion.CONFIRMADA,
      usuario,
      {
        fechaConfirmacion: new Date(),
      },
    );
  }

  pagar(id: string, usuario?: UsuarioAuditoria) {
    return this.cambiarEstado(
      id,
      [EstadoLiquidacion.CONFIRMADA],
      EstadoLiquidacion.PAGADA,
      usuario,
      {
        fechaPago: new Date(),
      },
    );
  }

  anular(id: string, motivo: string, usuario?: UsuarioAuditoria) {
    return this.cambiarEstado(
      id,
      [EstadoLiquidacion.BORRADOR, EstadoLiquidacion.CONFIRMADA],
      EstadoLiquidacion.ANULADA,
      usuario,
      { motivoAnulacion: motivo.trim() },
    );
  }

  async findAll(filtros: {
    anio?: number;
    mes?: number;
    choferId?: string;
    estado?: EstadoLiquidacion;
  }): Promise<Liquidacion[]> {
    const qb = this.repo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.chofer', 'chofer')
      .withDeleted();
    if (filtros.anio) qb.andWhere('l.anio = :anio', { anio: filtros.anio });
    if (filtros.mes) qb.andWhere('l.mes = :mes', { mes: filtros.mes });
    if (filtros.choferId)
      qb.andWhere('l.choferId = :c', { c: filtros.choferId });
    if (filtros.estado) qb.andWhere('l.estado = :e', { e: filtros.estado });
    return qb
      .orderBy('l.anio', 'DESC')
      .addOrderBy('l.mes', 'DESC')
      .addOrderBy('chofer.apellido', 'ASC')
      .getMany();
  }

  async findOne(id: string): Promise<Liquidacion> {
    const liq = await this.repo.findOne({
      where: { id },
      relations: [
        'chofer',
        'viajes',
        'viajes.viaje',
        'viajes.viaje.origen',
        'viajes.viaje.destino',
        'viajes.viaje.camion',
        'conceptos',
      ],
      withDeleted: true,
    });
    if (!liq) throw new NotFoundException('Liquidación no encontrada');
    return liq;
  }

  // ---- Catálogo de conceptos ----
  findConceptos(soloActivos = true) {
    return this.conceptoRepo.find({
      where: soloActivos ? { activo: true } : { deletedAt: IsNull() },
      order: { tipo: 'ASC', nombre: 'ASC' },
    });
  }

  async crearConcepto(dto: Partial<Concepto>) {
    const existe = await this.conceptoRepo.findOne({
      where: { nombre: dto.nombre?.trim() },
    });
    if (existe)
      throw new ConflictException('Ya existe un concepto con ese nombre');
    return this.conceptoRepo.save(
      this.conceptoRepo.create({
        ...dto,
        nombre: dto.nombre?.trim(),
        activo: dto.activo ?? true,
      }),
    );
  }

  async actualizarConcepto(id: string, dto: Partial<Concepto>) {
    if (dto.nombre) {
      const otro = await this.conceptoRepo.findOne({
        where: { nombre: dto.nombre.trim(), id: Not(id) },
      });
      if (otro)
        throw new ConflictException('Ya existe un concepto con ese nombre');
    }
    await this.conceptoRepo.update(id, dto);
    return this.conceptoRepo.findOneByOrFail({ id });
  }

  async eliminarConcepto(id: string) {
    await this.conceptoRepo.softDelete(id);
  }
}
