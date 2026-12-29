# 📦 Inventario App — Frontend

Interfaz web del sistema de inventario: dashboard de existencias, registro de entradas y salidas por ruta, configuración de periodos y descarga de reportes en Excel y PDF.

🔗 **Demo:** [inventario-app-front.vercel.app](https://inventario-app-front.vercel.app) · **API:** [inventario-app](https://github.com/balvin22/inventario-app)

## ✨ Funcionalidades

- **Despacho:** salida de varios productos a una misma ruta en una sola pantalla, con el stock a la vista.
- **Ajuste por conteo:** se escribe lo que hay en bodega y se registra la diferencia, con su motivo (administrador y jefe de bodega).
- **Historial:** quién cambió, anuló o desactivó cada registro y cómo estaba antes (administrador y jefe de bodega).
- **Nada se pierde:** los movimientos se anulan con un motivo y se pueden restaurar; productos, periodos y rutas se desactivan y se reactivan (administrador y jefe de bodega).
- **Presentación de cada producto:** unidad, contenido (500 g) y empaques (caja × 24, × 12…). Se puede registrar por empaques y la aplicación calcula el total.
- **Aviso de stock mínimo** opcional por producto.
- **Inicio de sesión** con cuatro roles (administrador, jefe de bodega, operador y consulta): cada uno ve solo las acciones que puede hacer.
- **Dashboard de inventario global** con búsqueda, filtros por categoría y periodo, y paginación.
- **Detalle por periodo:** desglose por semanas y resumen de consumo por ruta.
- **Productos:** tarjetas de estadísticas, tabla y formulario para crear y editar.
- **Movimientos:** registro de entradas y salidas, con destino a una ruta o a un tercero. Muestra quién registró cada uno y avisa si una salida supera el stock.
- **Configuración:** gestión de periodos, semanas, rutas y usuarios (los usuarios, solo el administrador).
- **Reportes:** descarga del inventario en Excel y del acta de entrega en PDF.
- Notificaciones con toasts, estados vacíos y diseño responsive.

## 🛠️ Stack

React 19 · Vite 7 · Tailwind CSS 4 · React Router 7 · TanStack Query · Axios · Lucide Icons · React Hot Toast · Vitest · desplegado en Vercel

## 🗂️ Estructura

```
src/
├── api/          # cliente Axios y consultas con memoria (TanStack Query)
├── context/      # sesión del usuario
├── components/   # dashboard, productos, movimientos, configuracion, ui
├── layouts/      # layout principal con navegación
├── lib/          # formato de números y fechas, filtros en la dirección, categorías
├── pages/        # Login, Dashboard, Periodo, Productos, Movimientos, Despacho, Configuracion
└── pruebas/      # pruebas automáticas
```

Las páginas leen con `useDatos`/`usePagina` y modifican con `useAccion` (`src/api/consultas.js`), que se encargan de la memoria, los reintentos, los avisos y la actualización de lo que está en pantalla. Los colores y estilos comunes están en `src/index.css`.

## 🚀 Cómo ejecutarlo

Necesitas la [API](https://github.com/balvin22/inventario-app) corriendo en local o desplegada.

```bash
git clone https://github.com/balvin22/inventario-app-front.git
cd inventario-app-front
npm install
npm run dev
```

Por defecto apunta a `http://127.0.0.1:8000`. Para usar otra API, crea un archivo `.env`:

```env
VITE_API_URL=https://tu-api.onrender.com
```

La API debe incluir la dirección de este frontend en su variable `CORS_ORIGINS`. Para entrar por primera vez, usa el administrador definido allí con `ADMIN_USUARIO` y `ADMIN_PASSWORD`.

## 🧪 Pruebas

```bash
npm test
npm run lint
```

No necesitan la API: simulan sus respuestas. GitHub Actions las ejecuta en cada pull request.

## 👤 Autor

**Sebastián Balvín** · [GitHub](https://github.com/balvin22)
