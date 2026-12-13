# Sr. Chorizón — NestJS (MVC) + SQLite

MVP del *Documento de formulación* y de las historias de usuario HU01–HU06 (Actividad 4).
Todo el proyecto vive en una sola aplicación NestJS con patrón **Modelo–Vista–Controlador**, al estilo de Django:
las páginas se arman en el servidor con plantillas Handlebars (`views/`) y la base es un archivo SQLite que el
proyecto crea solo. Sin Docker y sin instalar ninguna base de datos.

## Arranque

Requisito: Node 18 o superior.

```bash
npm install
npm run start:dev
```

Abre **http://localhost:3000**. En el primer arranque crea `data/chorizon.sqlite`, las tablas y datos de ejemplo
(3 usuarios, insumos, productos con receta). Se desactiva con `AUTO_SEED=false`.

Usuarios de prueba (clave `Chorizon2026*`): `gerente`, `jefe`, `cajero`.
Opcional: `cp .env.example .env` para cambiar puerto, secreto JWT o ruta del archivo.

## MVC

| Capa | Dónde | Qué hay |
|------|-------|---------|
| **Modelo** | `src/entities/` + los *services* | Entidades TypeORM (usuarios, productos, recetas, insumos, ventas, movimientos) y las reglas de negocio |
| **Vista** | `views/*.hbs` | Plantillas Handlebars con `layout.hbs` y parciales; `public/styles.css` para los estilos |
| **Controlador** | `src/web/*.controller.ts` | Reciben el formulario, llaman al modelo y renderizan la vista |

La API JSON (`src/*/**.controller.ts` bajo `/api`) queda disponible para pruebas con Postman, pero las páginas
ya no dependen de ella: el navegador recibe HTML listo.

## Páginas

| Ruta | Quién entra | Historias |
|------|-------------|-----------|
| `/login` | todos | HU01 |
| `/caja` | cajero, jefe, gerente | HU02, HU03 |
| `/inventario` | jefe, gerente | HU04, HU06 |
| `/panel` | gerente | HU05, HU06 |

`/` redirige a la página que corresponde al rol de quien inició sesión.

## Cobertura de las historias

| HU | Cómo se cumple |
|----|----------------|
| HU01 | Login con usuario y contraseña (bcrypt). La sesión viaja en una cookie HttpOnly con JWT; cada venta y movimiento queda asociado al usuario |
| HU02 | Botones de productos, carrito con total automático y un UUID por venta en el formulario: reenviar la página no duplica el cobro |
| HU03 | Al cobrar, lee las recetas y descuenta los insumos dentro de **una transacción** (una venta a la vez); si falta stock no registra nada y avisa qué insumo falta |
| HU04 | Formulario de entrada de proveedor o merma: exige tipo y cantidad, suma o resta el stock y deja el movimiento en el kardex |
| HU05 | Panel con ingresos, número de ventas y ticket promedio del día (hora de El Salvador), y la tabla de ventas. Se refresca solo cuando entra una venta, usando el stream SSE de la API |
| HU06 | Tabla de existencias con unidad de medida y marca de nivel crítico cuando el stock baja del mínimo |

Roles: `CAJERO` (cobrar), `JEFE_TURNO` (además entradas, mermas y existencias), `GERENTE` (todo, incluido el panel
y la administración de productos, recetas, insumos y usuarios por la API).

## Estructura

```
views/             vistas (layout, login, caja, inventario, panel, partials)
public/styles.css  estilos
src/web/           controladores de las páginas (MVC)
src/entities/      modelo de datos (MER)
src/auth, users    login, JWT en cookie y roles
src/products       productos y recetas
src/inventory      insumos, entradas, mermas, kardex
src/sales          cobro y descuento automático
src/dashboard      resumen del día y stream en vivo
src/seed           datos de ejemplo del primer arranque
```

## Notas

- Para empezar de cero: borra la carpeta `data/` y vuelve a arrancar.
- Moneda: USD (sede en El Salvador). Se cambia en el helper `money` de `src/web/hbs-setup.ts`.
- SQLite corre dentro del proceso (`sql.js`): suficiente para una sede y pocos usuarios a la vez, que es el alcance del MVP.
- Fuera de alcance, según el documento: pagos electrónicos, facturación electrónica, nómina, apps nativas y multi-sucursal.
