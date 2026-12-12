# 📦 Inventario App — Frontend

Interfaz web del sistema de inventario: dashboard de existencias, registro de entradas y salidas por ruta, configuración de periodos y descarga de reportes en Excel y PDF.

🔗 **Demo:** [inventario-app-front.vercel.app](https://inventario-app-front.vercel.app) · **API:** [inventario-app](https://github.com/balvin22/inventario-app)

## ✨ Funcionalidades

- **Dashboard de inventario global** con búsqueda, filtros por categoría y periodo, y paginación.
- **Detalle por periodo:** desglose por semanas y resumen de consumo por ruta.
- **Productos:** tarjetas de estadísticas, tabla y formulario para crear y editar.
- **Movimientos:** registro de entradas y salidas, con destino a una ruta o a un tercero.
- **Configuración:** gestión de periodos, semanas y rutas.
- **Reportes:** descarga del inventario en Excel y del acta de entrega en PDF.
- Notificaciones con toasts, estados vacíos y diseño responsive.

## 🛠️ Stack

React 19 · Vite 7 · Tailwind CSS 4 · React Router 7 · Axios · Lucide Icons · React Hot Toast · desplegado en Vercel

## 🗂️ Estructura

```
src/
├── api/          # cliente Axios (URL de la API por variable de entorno)
├── hooks/        # lógica de datos: useProductos, useMovimientos, usePeriodos, useRutas...
├── components/   # dashboard, productos, movimientos, configuracion, ui
├── layouts/      # layout principal con navegación
└── pages/        # Dashboard, Productos, Movimientos, Configuracion
```

La lógica de consumo de la API vive en **custom hooks**, así que las páginas solo se encargan de mostrar los datos.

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

## 👤 Autor

**Sebastián Balvín** · [GitHub](https://github.com/balvin22)
