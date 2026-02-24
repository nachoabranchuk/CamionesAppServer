import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { User } from './entidades/seguridad/users/users.entity';
import { Acciones } from './entidades/seguridad/acciones/acciones.entity';
import { Formulario } from './entidades/seguridad/formulario/formulario.entity';
import { Modulo } from './entidades/seguridad/modulo/modulo.entity';
import { Grupo } from './entidades/seguridad/grupos/grupos.entity';
import { Marca } from './marcas/marca.entity';
import { TipoCarga } from './tipos-carga/tipo-carga.entity';
import { Chofer } from './choferes/chofer.entity';
import { Camion } from './camiones/camion.entity';
import { Viaje } from './viajes/viaje.entity';
import { UsersModule } from './entidades/seguridad/users/users.module';
import { ModuloModule } from './entidades/seguridad/modulo/modulo.module';
import { FormularioModule } from './entidades/seguridad/formulario/formulario.module';
import { AccionesModule } from './entidades/seguridad/acciones/acciones.module';
import { GruposModule } from './entidades/seguridad/grupos/grupos.module';
import { AuthModule } from './auth/auth.module';
import { MarcasModule } from './marcas/marcas.module';
import { TiposCargaModule } from './tipos-carga/tipos-carga.module';
import { ChoferesModule } from './choferes/choferes.module';
import { CamionesModule } from './camiones/camiones.module';
import { ViajesModule } from './viajes/viajes.module';
import { ReportesModule } from './reportes/reportes.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'password',
      database: 'camiones_app',
      entities: [
        User,
        Acciones,
        Formulario,
        Modulo,
        Grupo,
        Marca,
        TipoCarga,
        Chofer,
        Camion,
        Viaje,
      ],
      synchronize: false,
      logging: true,
    }),
    UsersModule,
    ModuloModule,
    FormularioModule,
    AccionesModule,
    GruposModule,
    AuthModule,
    MarcasModule,
    TiposCargaModule,
    ChoferesModule,
    CamionesModule,
    ViajesModule,
    ReportesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
