import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TipoCarga } from './tipo-carga.entity';
import type { CreateTipoCargaDto, UpdateTipoCargaDto } from './tipo-carga.dto';

@Injectable()
export class TiposCargaService {
  constructor(
    @InjectRepository(TipoCarga)
    private repo: Repository<TipoCarga>,
  ) {}

  async create(dto: CreateTipoCargaDto): Promise<TipoCarga> {
    const tipo = this.repo.create({
      nombre: dto.nombre,
      unidadMedida: dto.unidadMedida,
      activo: dto.activo ?? true,
    });
    return this.repo.save(tipo);
  }

  async findAll(activoOnly = true): Promise<TipoCarga[]> {
    const qb = this.repo.createQueryBuilder('t');
    if (activoOnly) qb.andWhere('t.activo = :activo', { activo: true });
    return qb.orderBy('t.nombre').getMany();
  }

  async findOne(id: string): Promise<TipoCarga | null> {
    return this.repo.findOne({ where: { id } });
  }

  async update(id: string, dto: UpdateTipoCargaDto): Promise<TipoCarga> {
    await this.repo.update(id, dto as Partial<TipoCarga>);
    return this.repo.findOne({ where: { id } }) as Promise<TipoCarga>;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
