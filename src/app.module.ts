import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entidades/seguridad/users/users.entity';
import { Acciones } from './entidades/seguridad/acciones/acciones.entity';
import { Formulario } from './entidades/seguridad/formulario/formulario.entity';
import { Modulo } from './entidades/seguridad/modulo/modulo.entity';
import { Grupo } from './entidades/seguridad/grupos/grupos.entity';
import { Camion } from './entidades/seguridad/registrar viaje/camion/camion.entity';
import { Detalleviaje } from './entidades/seguridad/registrar viaje/detalleviaje/detalleviaje.entity';
import { Producto } from './entidades/seguridad/registrar viaje/producto/producto.entity';
import { Viaje } from './entidades/seguridad/registrar viaje/viaje/viaje.entity';
import { ViajeModule } from './entidades/seguridad/registrar viaje/viaje/viaje.module';
import { Ticket } from './entidades/seguridad/registrar viaje/ticket/tickets.entity';
import { TicketModule } from './entidades/seguridad/registrar viaje/ticket/ticket.module';
import { ProductoModule } from './entidades/seguridad/registrar viaje/producto/producto.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'root',
      database: 'camiones_app',
      entities: [User, Acciones, Formulario, Modulo, Grupo, Camion, Detalleviaje, Producto, Viaje, Ticket],
      synchronize: true,
      logging: true
    }),
    ViajeModule,
    TicketModule,
    ProductoModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
