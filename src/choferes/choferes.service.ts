import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chofer } from './chofer.entity';
import type { CreateChoferDto, UpdateChoferDto } from './chofer.dto';

@Injectable()
export class ChoferesService {
  constructor(
    @InjectRepository(Chofer)
    private repo: Repository<Chofer>,
  ) {}

  async create(dto: CreateChoferDto): Promise<Chofer> {
    const existing = await this.repo.findOne({
      where: { dni: dto.dni },
      withDeleted: true,
    });
    if (existing) {
      if (existing.deletedAt) {
        await this.repo.restore(existing.id);
        await this.repo.update(existing.id, {
          nombre: dto.nombre,
          apellido: dto.apellido,
          telefono: dto.telefono,
          email: dto.email ?? null,
          porcentajeComision: dto.porcentajeComision ?? 15,
          activo: dto.activo ?? true,
        });
        return this.repo.findOne({
          where: { id: existing.id },
        }) as Promise<Chofer>;
      }
      throw new ConflictException('Ya existe un chofer con ese DNI');
    }
    const chofer = this.repo.create({
      nombre: dto.nombre,
      apellido: dto.apellido,
      dni: dto.dni,
      telefono: dto.telefono,
      email: dto.email ?? null,
      porcentajeComision: dto.porcentajeComision ?? 15,
      activo: dto.activo ?? true,
    });
    return this.repo.save(chofer);
  }

  async findAll(activoOnly = true): Promise<Chofer[]> {
    const qb = this.repo.createQueryBuilder('c');
    if (activoOnly) qb.andWhere('c.activo = :activo', { activo: true });
    return qb.orderBy('c.apellido').addOrderBy('c.nombre').getMany();
  }

  async findOne(id: string): Promise<Chofer | null> {
    return this.repo.findOne({ where: { id } });
  }

  async update(id: string, dto: UpdateChoferDto): Promise<Chofer> {
    if (dto.dni != null) {
      const other = await this.repo.findOne({ where: { dni: dto.dni } });
      if (other && other.id !== id) {
        throw new ConflictException('Ya existe un chofer con ese DNI');
      }
    }
    await this.repo.update(id, dto as Partial<Chofer>);
    return this.repo.findOne({ where: { id } }) as Promise<Chofer>;
  }

  async remove(id: string): Promise<void> {
    await this.repo.softDelete(id);
  }
}
