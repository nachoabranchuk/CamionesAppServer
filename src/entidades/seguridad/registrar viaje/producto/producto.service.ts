import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, UpdateResult } from 'typeorm';
import { Producto } from './producto.entity';


@Injectable()
export class ProductoService {
  constructor(
    @InjectRepository(Producto)
    private productoRepository: Repository<Producto>,
  ) {}

  async findAvailableProducts(): Promise<Producto[]> {
    const lista = await this.productoRepository.find();
    return lista.filter((prod) => !prod.estaEliminado)
  }

  findOne(id: number): Promise<Producto | null> {
    return this.productoRepository.findOneBy({ id });
  }

  async eliminar(id: number): Promise<void> {
    try {
      const productoEncontrado = await this.productoRepository.findOneBy({id});
      if(!productoEncontrado) {
        throw new Error ("el producto que se quiere eliminar no existe");
      }

      await this.productoRepository.update({id}, {...productoEncontrado, estaEliminado: true});
      
    } catch (error) {
      
console.error(error)

    }
    
    
  }

   async agregar(producto : Omit<Producto, "id">): Promise<void> {
    try {
      const productoEncontrado = await this.productoRepository.findOneBy({nombre: producto.nombre});
      if(productoEncontrado) {
        throw new Error ("el producto ya fue agregado anteriormente");
      }
      const nuevoProducto = this.productoRepository.create({nombre: producto.nombre, tipo: producto.tipo, precio: producto.precio });
    await this.productoRepository.save(nuevoProducto);

    } catch (error) {
      
console.error(error)

    }
    
  }

  async modificar(producto: Producto): Promise<Producto | string> {
  try {
    const productoEncontrado = await this.productoRepository.findOneBy({id: producto.id});
      if(!productoEncontrado) {
        throw new Error ("el producto que se quiere modificar no existe");
      }
      await this.productoRepository.update({id: producto.id}, {nombre: producto.nombre, tipo: producto.tipo, precio: producto.precio });
      return producto;
  } catch (error) {
    console.error(error)
    return "Ha ocurrido un error al intentar modificar el producto " + producto.id
  }
    
  }
  
}