import { Entity, PrimaryGeneratedColumn, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/users.entity';
import { Detalleviaje } from '../detalleviaje/detalleviaje.entity';
import { Ticket } from '../ticket/tickets.entity';

@Entity()
export class Viaje {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => Detalleviaje, (detalle) => detalle.id, {
    cascade: true,
  })
  @JoinColumn({ name: 'detalleViajeId' })
  detalleViaje: Detalleviaje;

  @OneToOne(() => User, (user) => user.id)
  @JoinColumn()
  user: User;

  @OneToOne(() => Ticket, (ticket) => ticket.idTicket)
  @JoinColumn({ name: 'ticketId' })
  ticket: Ticket;
}