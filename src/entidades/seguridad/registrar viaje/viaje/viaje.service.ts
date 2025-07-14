import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Viaje } from './viaje.entity';
import { User } from '../../users/users.entity';
import { Detalleviaje } from '../detalleviaje/detalleviaje.entity';


@Injectable()
export class ViajeService {
  constructor(
    @InjectRepository(Viaje)
    private viajeRepository: Repository<Viaje>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Detalleviaje)
    private detalleRepository: Repository<Detalleviaje>,
  ) {}

  findAll(): Promise<Viaje[]> {
    return this.viajeRepository.find();
  }

  findOne(id: number): Promise<Viaje | null> {
    return this.viajeRepository.findOneBy({ id });
  }

  async generarViaje(idCamionero: User["id"], detalle:  Omit<Detalleviaje, "id" | "estado">): Promise<void> {
   try {
  const camionero = await this.userRepository.findOneBy({ id: idCamionero });
  if (!camionero) {
    throw new Error("El camionero no se encuentra registrado en el sistema.");
  }

  const viajeActual = await this.viajeRepository.find({
    where: { user: { id: camionero.id } },
    relations: ['user'],
  });


  const detalleCreado = this.detalleRepository.create({
    ...detalle,
    estado: "En curso",
    fecha: new Date()
  });

  const viaje = new Viaje();
  viaje.user = camionero;
  viaje.detalleviaje = detalleCreado;
  this.viajeRepository.create(viaje);
  await this.viajeRepository.save(viaje);

  console.log("Viaje creado con éxito:", viaje);
} catch (error) {
  console.error("Error al generar el viaje:", error);
}

  }
}