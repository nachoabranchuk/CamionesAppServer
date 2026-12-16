import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailerModule } from '@nestjs-modules/mailer';
import { AccionesModule } from './entidades/seguridad/acciones/acciones.module';
import { UsersModule } from './entidades/seguridad/users/users.module';
import { ModuloModule } from './entidades/seguridad/modulo/modulo.module';
import { FormularioModule } from './entidades/seguridad/formulario/formulario.module';
import { GruposModule } from './entidades/seguridad/grupos/grupos.module';
import { MarcasModule } from './marcas/marcas.module';
import { TiposCargaModule } from './tipos-carga/tipos-carga.module';
import { ChoferesModule } from './choferes/choferes.module';
import { CamionesModule } from './camiones/camiones.module';
import { ViajesModule } from './viajes/viajes.module';
import { ReportesModule } from './reportes/reportes.module';
import { AuthModule } from './auth/auth.module';
import { UbicacionesModule } from './ubicaciones/ubicaciones.module';
import { LiquidacionesModule } from './liquidaciones/liquidaciones.module';
import { AuditoriaModule } from './auditoria/auditoria.module';
import { ResguardoModule } from './resguardo/resguardo.module';

@Module({
  imports: [
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    MailerModule.forRoot({
      transport: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587', 10),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      },
      defaults: {
        from:
          process.env.EMAIL_FROM || '"CamionesApp" <noreply@camionesapp.com>',
      },
    }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '3306', 10),
      username: process.env.DB_USERNAME || 'root',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_DATABASE || 'camiones_app',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      // synchronize: false evita que TypeORM intente DROP INDEX en FKs (error ER_DROP_INDEX_FK en MySQL).
      // Gestiona el esquema con seed.sql o migraciones.
      synchronize: false,
      logger: 'debug',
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
    UbicacionesModule,
    AuditoriaModule,
    LiquidacionesModule,
    ResguardoModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
