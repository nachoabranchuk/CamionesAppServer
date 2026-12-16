# Etapa 1: correcciones del profe y bugs

## Cómo reemplazar (hacé primero una copia de tus carpetas actuales)

**Back (CamionesAppServer)**
1. Borrá tu carpeta `src` entera y poné la de este zip. Hay que borrarla, porque así desaparece la carpeta vieja `src/entidades/seguridad/registrar viaje`.
2. Reemplazá `seed.sql` y `.env.example`, y copiá `migrations/002_etapa1_permisos_y_ubicaciones.sql`.
3. Tu `.env`, `node_modules` y `package.json` quedan como están.

**Front (camiones-fe)**
1. Borrá tu carpeta `src` entera y poné la de este zip.

## Base de datos (elegí una opción)
- **Opción A: mantener tus datos.** En MySQL Workbench abrí y ejecutá `migrations/002_etapa1_permisos_y_ubicaciones.sql` sobre `camiones_app`. Pasa los permisos de cada grupo a acciones sueltas y crea una ubicación por cada origen y destino que ya tengas en los viajes.
- **Opción B: empezar de cero.** Ejecutá `seed.sql`, que borra todo. Usuario: admin@test.com / password1234.

Después levantá el back (`npm run dev`) y el front (`npm run dev`), y **volvé a iniciar sesión** para que se recarguen los permisos.

## Qué cambió
| Tema | Cambio |
|---|---|
| Corrección del profe: grupos | Al crear o editar un grupo aparece el árbol Módulo > Formulario > Acciones. Marcás el formulario entero o desplegás y elegís acciones sueltas. Tabla nueva `grupo_permiso` (grupo, formulario, acción), reemplaza a `grupo_formulario`. |
| Corrección del profe: origen y destino | ABM nuevo de Ubicaciones (Operaciones > Ubicaciones). El viaje guarda `origenId` y `destinoId`. Formulario y acciones nuevas en seguridad: Gestionar Ubicaciones. |
| Corrección del profe: buscador | Componente `SearchableSelect`: se escribe para filtrar, con flechas + Enter. Se usa en chofer, camión, tipo de carga, origen, destino y en el filtro de chofer. |
| Seguridad en el back | Todos los controladores exigen login (`@Protegido()`) y controlan permisos por acción (`@RequiereAcciones`). Antes `AccionesGuard` no se usaba y viajes, choferes, camiones, marcas y tipos de carga no pedían login. Se quitó `POST /auth/register` (era público). |
| Registrar viaje | Se corrigió el orden de las validaciones ("no encontrado" antes que "no activo"). No se permiten fechas futuras. Origen y destino tienen que ser distintos. Endpoints nuevos `PUT /viajes/:id/iniciar` y `/cancelar` con transiciones válidas. No se edita un viaje finalizado o cancelado, ni se elimina uno finalizado (se usa para sueldos). |
| Bugs encontrados | Relación `gruposHijos`/`gruposPadres` mal cruzada en la entidad Grupo. La fecha por defecto usaba UTC y después de las 21 hs ponía el día siguiente. Errores de TypeScript que hacían fallar `npm run build`. |
| Limpieza | Se borró el código viejo `registrar viaje` (otra entidad Viaje sobre la misma tabla). `.env.example` sin restos de BarApp. |

## Cómo lo probé
MySQL 8 con `seed.sql`, y por separado tu seed viejo + la migración 002. Back y front compilan (`npm run build`). Pruebas por API: sin token devuelve 401; el Operador no puede eliminar viajes, crear choferes ni ver grupos (403); fecha futura, origen igual a destino, finalizar un pendiente y cancelar un finalizado devuelven error. En el navegador probé el alta de un grupo con acciones sueltas y el registro de un viaje usando los buscadores.

## Grupo de ejemplo
En `seed.sql` el grupo **Operador** tiene acciones sueltas: Viajes sin "Eliminar Viaje", y solo "Ver" en choferes, camiones y ubicaciones. Sirve para mostrarle al profe la corrección.
