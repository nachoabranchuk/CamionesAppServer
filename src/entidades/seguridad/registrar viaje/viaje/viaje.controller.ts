import { Body, Controller, Post, Req } from '@nestjs/common';
import { ViajeService } from './viaje.service';
import { Detalleviaje } from '../detalleviaje/detalleviaje.entity';
import { User } from '../../users/users.entity';

@Controller("viajes")
export class ViajeController {
  constructor(private readonly viajeService: ViajeService) {}

  @Post("/generar")
  generarViaje(@Body("detalle") detalleViaje: Omit<Detalleviaje, "id" | "estado">, @Body("camionero") idCamionero: User["id"]): string {
    this.viajeService.generarViaje(idCamionero, detalleViaje);
    return 'Viaje generado correctamente';
  }
}
