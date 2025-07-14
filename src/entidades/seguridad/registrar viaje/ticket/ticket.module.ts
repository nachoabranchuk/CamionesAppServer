
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Ticket } from './tickets.entity';
import { TicketsService } from './ticket.service';
import { TicketsController } from './ticket.controller';
import { Viaje } from '../viaje/viaje.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Ticket, Viaje])],
  providers: [TicketsService],
  controllers: [TicketsController],
})
export class TicketModule {}