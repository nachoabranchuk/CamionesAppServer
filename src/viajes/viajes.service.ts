import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Viaje } from './viaje.entity';
import { EstadoViaje } from './estado-viaje.enum';
import { Chofer } from '../choferes/chofer.entity';
import { Camion } from '../camiones/camion.entity';
import { TipoCarga } from '../tipos-carga/tipo-carga.entity';
import { Ubicacion } from '../ubicaciones/ubicacion.entity';
import type {
  CreateViajeDto,
  UpdateViajeDto,
  FinalizarViajeDto,
} from './viaje.dto';

@Injectable()
export class ViajesService {
  constructor(
    @InjectRepository(Viaje)
    private repo: Repository<Viaje>,
  ) {}

  /** Parsea fecha desde string YYYY-MM-DD, Date o ISO; evita Invalid Date por timezone */
  private parseFecha(value: unknown): Date {
    if (value == null) throw new BadRequestException('Fecha inválida');
    if (value instanceof Date) {
      if (Number.isNaN(value.getTime()))
        throw new BadRequestException('Fecha inválida');
      return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    const str = typeof value === 'string' ? value.trim() : String(value).trim();
    if (!str) throw new BadRequestException('Fecha inválida');
    const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, y, m, d] = match;
      const date = new Date(Number(y), Number(m) - 1, Number(d));
      if (!Number.isNaN(date.getTime())) return date;
    }
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
      );
    }
    throw new BadRequestException('Fecha inválida');
  }

  private calcularTotal(viaje: Pick<Viaje, 'valor' | 'pesoEstimado' | 'pesoFinal'>): number {
    const pesoBase =
      viaje.pesoFinal != null && !Number.isNaN(Number(viaje.pesoFinal))
        ? Number(viaje.pesoFinal)
        : Number(viaje.pesoEstimado);
    const valorUnitario = Number(viaje.valor);
    const total = valorUnitario * pesoBase;
    return Number.isNaN(total) ? 0 : Number(total.toFixed(2));
  }

  /** No se permiten viajes con fecha posterior a hoy (RF4) */
  private validarFechaNoFutura(fecha: Date): void {
    const hoy = new Date();
    const finDeHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    if (fecha.getTime() > finDeHoy.getTime()) {
      throw new BadRequestException('La fecha del viaje no puede ser futura');
    }
  }

  private async buscarChofer(id: string): Promise<Chofer> {
    const chofer = await this.repo.manager
      .getRepository(Chofer)
      .findOne({ where: { id } });
    if (!chofer) throw new BadRequestException('Chofer no encontrado');
    if (!chofer.activo) throw new BadRequestException('El chofer no está activo');
    return chofer;
  }

  private async buscarCamion(id: string): Promise<Camion> {
    const camion = await this.repo.manager
      .getRepository(Camion)
      .findOne({ where: { id } });
    if (!camion) throw new BadRequestException('Camión no encontrado');
    if (!camion.activo) throw new BadRequestException('El camión no está activo');
    return camion;
  }

  private async buscarTipoCarga(id: string): Promise<TipoCarga> {
    const tipoCarga = await this.repo.manager
      .getRepository(TipoCarga)
      .findOne({ where: { id } });
    if (!tipoCarga) throw new BadRequestException('Tipo de carga no encontrado');
    return tipoCarga;
  }

  private async buscarUbicacion(id: string, campo: string): Promise<Ubicacion> {
    const ubicacion = await this.repo.manager
      .getRepository(Ubicacion)
      .findOne({ where: { id } });
    if (!ubicacion) throw new BadRequestException(`${campo} no encontrado`);
    if (!ubicacion.activo) throw new BadRequestException(`${campo} no está activo`);
    return ubicacion;
  }

  async create(dto: CreateViajeDto): Promise<Viaje> {
    const fecha = this.parseFecha(dto.fecha);
    this.validarFechaNoFutura(fecha);
    const kilometrosEstimados = Number(dto.kilometrosEstimados);
    const pesoEstimado = Number(dto.pesoEstimado);
    const valor = Number(dto.valor); // valor por unidad de peso
    if (Number.isNaN(kilometrosEstimados) || kilometrosEstimados <= 0) {
      throw new BadRequestException('Kilómetros estimados deben ser mayor a 0');
    }
    if (Number.isNaN(pesoEstimado) || pesoEstimado <= 0) {
      throw new BadRequestException('Peso estimado debe ser mayor a 0');
    }
    if (Number.isNaN(valor) || valor < 0) {
      throw new BadRequestException('Valor debe ser mayor o igual a 0');
    }
    if (dto.origenId === dto.destinoId) {
      throw new BadRequestException('El origen y el destino deben ser distintos');
    }

    const chofer = await this.buscarChofer(dto.choferId);
    const camion = await this.buscarCamion(dto.camionId);
    const tipoCarga = await this.buscarTipoCarga(dto.tipoCargaId);
    const origen = await this.buscarUbicacion(dto.origenId, 'Origen');
    const destino = await this.buscarUbicacion(dto.destinoId, 'Destino');

    const viaje = this.repo.create({
      fecha,
      origen,
      destino,
      chofer,
      camion,
      tipoCarga,
      kilometrosEstimados,
      pesoEstimado,
      pesoFinal: null,
      valor,
      valorTotal: this.calcularTotal({ valor, pesoEstimado, pesoFinal: null }),
      estado: EstadoViaje.PENDIENTE,
    });
    const saved = await this.repo.save(viaje);
    return this.findOne(saved.id) as Promise<Viaje>;
  }

  async findAll(filters?: {
    fechaDesde?: string;
    fechaHasta?: string;
    choferId?: string;
    estado?: EstadoViaje;
    origen?: string;
    destino?: string;
  }): Promise<Viaje[]> {
    const qb = this.repo
      .createQueryBuilder('v')
      .leftJoinAndSelect('v.chofer', 'chofer')
      .leftJoinAndSelect('v.camion', 'camion')
      .leftJoinAndSelect('v.tipoCarga', 'tipoCarga')
      .leftJoinAndSelect('v.origen', 'origen')
      .leftJoinAndSelect('v.destino', 'destino');
    if (filters?.fechaDesde) {
      qb.andWhere('v.fecha >= :fechaDesde', { fechaDesde: filters.fechaDesde });
    }
    if (filters?.fechaHasta) {
      qb.andWhere('v.fecha <= :fechaHasta', { fechaHasta: filters.fechaHasta });
    }
    if (filters?.choferId) {
      qb.andWhere('v.choferId = :choferId', { choferId: filters.choferId });
    }
    if (filters?.estado) {
      qb.andWhere('v.estado = :estado', { estado: filters.estado });
    }
    if (filters?.origen) {
      qb.andWhere('origen.nombre LIKE :origen', { origen: `%${filters.origen}%` });
    }
    if (filters?.destino) {
      qb.andWhere('destino.nombre LIKE :destino', {
        destino: `%${filters.destino}%`,
      });
    }
    return qb
      .orderBy('v.fecha', 'DESC')
      .addOrderBy('v.createdAt', 'DESC')
      .getMany();
  }

  async findOne(id: string): Promise<Viaje | null> {
    return this.repo.findOne({
      where: { id },
      relations: ['chofer', 'camion', 'tipoCarga', 'origen', 'destino'],
    });
  }

  async update(id: string, dto: UpdateViajeDto): Promise<Viaje> {
    const viaje = await this.repo.findOne({
      where: { id },
      relations: ['origen', 'destino'],
    });
    if (!viaje) throw new NotFoundException('Viaje no encontrado');
    if (
      viaje.estado === EstadoViaje.FINALIZADO ||
      viaje.estado === EstadoViaje.CANCELADO
    ) {
      throw new BadRequestException(
        'No se puede modificar un viaje finalizado o cancelado',
      );
    }
    if (dto.fecha != null) {
      viaje.fecha = this.parseFecha(dto.fecha);
      this.validarFechaNoFutura(viaje.fecha);
    }
    if (dto.choferId != null) viaje.chofer = await this.buscarChofer(dto.choferId);
    if (dto.camionId != null) viaje.camion = await this.buscarCamion(dto.camionId);
    if (dto.tipoCargaId != null)
      viaje.tipoCarga = await this.buscarTipoCarga(dto.tipoCargaId);
    if (dto.origenId != null)
      viaje.origen = await this.buscarUbicacion(dto.origenId, 'Origen');
    if (dto.destinoId != null)
      viaje.destino = await this.buscarUbicacion(dto.destinoId, 'Destino');
    if (viaje.origen?.id === viaje.destino?.id) {
      throw new BadRequestException('El origen y el destino deben ser distintos');
    }
    if (dto.kilometrosEstimados != null)
      viaje.kilometrosEstimados = Number(dto.kilometrosEstimados);
    if (dto.pesoEstimado != null) viaje.pesoEstimado = Number(dto.pesoEstimado);
    if (dto.valor != null) viaje.valor = Number(dto.valor);
    viaje.valorTotal = this.calcularTotal({
      valor: viaje.valor,
      pesoEstimado: viaje.pesoEstimado,
      pesoFinal: viaje.pesoFinal,
    });
    await this.repo.save(viaje);
    return this.findOne(id) as Promise<Viaje>;
  }

  /** PENDIENTE -> EN_CURSO */
  async iniciar(id: string): Promise<Viaje> {
    const viaje = await this.repo.findOne({ where: { id } });
    if (!viaje) throw new NotFoundException('Viaje no encontrado');
    if (viaje.estado !== EstadoViaje.PENDIENTE) {
      throw new BadRequestException('Solo se puede iniciar un viaje pendiente');
    }
    viaje.estado = EstadoViaje.EN_CURSO;
    await this.repo.save(viaje);
    return this.findOne(id) as Promise<Viaje>;
  }

  /** PENDIENTE o EN_CURSO -> CANCELADO */
  async cancelar(id: string): Promise<Viaje> {
    const viaje = await this.repo.findOne({ where: { id } });
    if (!viaje) throw new NotFoundException('Viaje no encontrado');
    if (
      viaje.estado !== EstadoViaje.PENDIENTE &&
      viaje.estado !== EstadoViaje.EN_CURSO
    ) {
      throw new BadRequestException(
        'Solo se puede cancelar un viaje pendiente o en curso',
      );
    }
    viaje.estado = EstadoViaje.CANCELADO;
    await this.repo.save(viaje);
    return this.findOne(id) as Promise<Viaje>;
  }

  async finalizar(id: string, dto: FinalizarViajeDto): Promise<Viaje> {
    const viaje = await this.repo.findOne({ where: { id } });
    if (!viaje) throw new NotFoundException('Viaje no encontrado');
    if (viaje.estado !== EstadoViaje.EN_CURSO) {
      throw new BadRequestException(
        'Solo se puede finalizar un viaje en curso',
      );
    }
    viaje.pesoFinal = Number(dto.pesoFinal);
    viaje.estado = EstadoViaje.FINALIZADO;
    viaje.valorTotal = this.calcularTotal({
      valor: viaje.valor,
      pesoEstimado: viaje.pesoEstimado,
      pesoFinal: viaje.pesoFinal,
    });
    await this.repo.save(viaje);
    return this.findOne(id) as Promise<Viaje>;
  }

  async remove(id: string): Promise<void> {
    const viaje = await this.repo.findOne({ where: { id } });
    if (!viaje) throw new NotFoundException('Viaje no encontrado');
    if (viaje.estado === EstadoViaje.FINALIZADO) {
      throw new BadRequestException(
        'No se puede eliminar un viaje finalizado: se usa para calcular sueldos',
      );
    }
    await this.repo.softDelete(id);
  }
}
