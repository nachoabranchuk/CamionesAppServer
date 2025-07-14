import { Body, Controller, Delete, Get, Param, Post, Put } from "@nestjs/common";
import { ProductoService } from "./producto.service";
import { Producto } from "./producto.entity";




@Controller("producto")
export class ProductoController {
  constructor(private readonly productoService: ProductoService) {}
  @Get("/:id")
  async obtenerProductoById(@Param("id")id: number): Promise<string>{
    return JSON.stringify(await this.productoService.findOne(id));
  }
  @Get("/")
  async listarProductosDisponibles(): Promise<string>{
    return JSON.stringify(await this.productoService.findAvailableProducts());
  }
@Post("/")
  async agregarProducto(@Body() producto: Omit<Producto, "id">): Promise<string> {
    return JSON.stringify(await this.productoService.agregar(producto));
  }
  @Put("/")
  async modificarProducto(@Body() producto: Producto): Promise<string>{
    return JSON.stringify(await this.productoService.modificar(producto));
  }

  @Delete("/:id")
  async eliminarProducto(@Param("id") id: number) : Promise<string>{
    await this.productoService.eliminar(id)
    return "El producto se ha eliminado correctamente";
  }
}