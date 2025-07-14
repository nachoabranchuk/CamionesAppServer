import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Detalleviaje } from './detalleviaje.entity';


@Injectable()
export class DetalleviajeService {
  constructor(
    @InjectRepository(Detalleviaje)
    private detalleviajeRepository: Repository<Detalleviaje>,
  ) {}

  findAll(): Promise<Detalleviaje[]> {
    return this.detalleviajeRepository.find();
  }

  findOne(id: number): Promise<Detalleviaje | null> {
    return this.detalleviajeRepository.findOneBy({ id });
  }

  async remove(id: number): Promise<void> {
    await this.detalleviajeRepository.delete(id);
  }
}