import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Camion } from './camion.entity';


@Injectable()
export class CamionService {
  constructor(
    @InjectRepository(Camion)
    private camionRepository: Repository<Camion>,
  ) {}

  findAll(): Promise<Camion[]> {
    return this.camionRepository.find();
  }

  findOne(id: number): Promise<Camion | null> {
    return this.camionRepository.findOneBy({ id });
  }

  async remove(id: number): Promise<void> {
    await this.camionRepository.delete(id);
  }
}