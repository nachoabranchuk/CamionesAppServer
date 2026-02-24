import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Marca } from './marca.entity';
import type { CreateMarcaDto, UpdateMarcaDto } from './marca.dto';

@Injectable()
export class MarcasService {
  constructor(
    @InjectRepository(Marca)
    private repo: Repository<Marca>,
  ) {}

  async create(dto: CreateMarcaDto): Promise<Marca> {
    const existing = await this.repo.findOne({
      where: { nombre: dto.nombre },
      withDeleted: true,
    });
    if (existing) {
      if (existing.deletedAt) {
        await this.repo.restore(existing.id);
        await this.repo.update(existing.id, { activo: dto.activo ?? true });
        return this.repo.findOne({ where: { id: existing.id } }) as Promise<Marca>;
      }
      throw new ConflictException('Ya existe una marca con ese nombre');
    }
    const marca = this.repo.create({
      nombre: dto.nombre,
      activo: dto.activo ?? true,
    });
    return this.repo.save(marca);
  }

  async findAll(activoOnly = true): Promise<Marca[]> {
    const qb = this.repo.createQueryBuilder('m');
    if (activoOnly) qb.andWhere('m.activo = :activo', { activo: true });
    return qb.orderBy('m.nombre').getMany();
  }

  async findOne(id: string): Promise<Marca | null> {
    return this.repo.findOne({ where: { id } });
  }

  async update(id: string, dto: UpdateMarcaDto): Promise<Marca> {
    if (dto.nombre != null) {
      const other = await this.repo.findOne({
        where: { nombre: dto.nombre },
      });
      if (other && other.id !== id) {
        throw new ConflictException('Ya existe una marca con ese nombre');
      }
    }
    await this.repo.update(id, dto as Partial<Marca>);
    return this.repo.findOne({ where: { id } }) as Promise<Marca>;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
