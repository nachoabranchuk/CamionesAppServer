
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ticket } from './tickets.entity';
import { Viaje } from '../viaje/viaje.entity';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private ticketRepository: Repository<Ticket>,
    @InjectRepository(Viaje)
    private viajesRepository: Repository<Viaje>,
  ) {}

  findAll(): Promise<Ticket[]> {
    return this.ticketRepository.find();
  }

  findOne(id: number): Promise<Ticket | null> {
    return this.ticketRepository.findOneBy({ idTicket: id });
  }

  async generar(id: number): Promise<Ticket | null> {
  const viajeExistente = await this.viajesRepository.findOne({
    where: { id },
    relations: ['detalleViaje', 'detalleViaje.producto'],
  });

  if (!viajeExistente) {
    throw new Error(`Pedido con ID ${id} no encontrado`);
  }

  const total = viajeExistente.detalleViaje.producto.precio * viajeExistente.detalleViaje.cantidadToneladas;
  const ticket = this.ticketRepository.create({ total });
  const ticketCreado = await this.ticketRepository.save(ticket);

  viajeExistente.ticket = ticketCreado;
  await this.viajesRepository.save(viajeExistente);

  return ticketCreado;
}
}
