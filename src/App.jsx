import { lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { CloudOff } from 'lucide-react';
import { crearCliente } from './api/consultas';
import AuthProvider from './context/AuthProvider';
import { useAuth } from './context/AuthContext';
import ConfirmarProvider from './components/ui/ConfirmarProvider';
import LimiteError from './components/ui/LimiteError';
import PantallaCarga from './components/ui/PantallaCarga';
import Layout from './layouts/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

const PAGINAS = {
  Productos: () => import('./pages/Productos'),
  Movimientos: () => import('./pages/Movimientos'),
  Despacho: () => import('./pages/Despacho'),
  Periodo: () => import('./pages/Periodo'),
  Configuracion: () => import('./pages/Configuracion'),
};
const Productos = lazy(PAGINAS.Productos);
const Movimientos = lazy(PAGINAS.Movimientos);
const Despacho = lazy(PAGINAS.Despacho);
const Periodo = lazy(PAGINAS.Periodo);
const Configuracion = lazy(PAGINAS.Configuracion);

function Rutas() {
  const { usuario, estado, puedeGestionar, puedeRegistrar, reintentar } = useAuth();

  // Con la sesión iniciada, las demás páginas se descargan de fondo para que abran al instante
  useEffect(() => {
    if (!usuario) return;
    const espera = setTimeout(() => Object.values(PAGINAS).forEach((cargar) => cargar().catch(() => {})), 1500);
    return () => clearTimeout(espera);
  }, [usuario]);

  if (estado === 'cargando') return <PantallaCarga />;

  if (estado === 'sin_conexion') {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center">
        <CloudOff size={40} strokeWidth={1.5} className="text-stone-400" aria-hidden="true" />
        <p className="text-lg font-semibold">No se pudo conectar con el servidor</p>
        <button type="button" onClick={reintentar} className="btn btn-primario">Reintentar</button>
      </div>
    );
  }

  if (!usuario) return <Login />;

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="periodos/:id" element={<Periodo />} />
        <Route path="productos" element={<Productos />} />
        <Route path="movimientos" element={<Movimientos />} />
        <Route path="movimientos/despacho" element={puedeRegistrar ? <Despacho /> : <Navigate to="/movimientos" replace />} />
        <Route path="configuracion" element={puedeGestionar ? <Configuracion /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  const [cliente] = useState(crearCliente);

  return (
    <LimiteError>
      <QueryClientProvider client={cliente}>
        <BrowserRouter>
          <AuthProvider>
            <ConfirmarProvider>
              <Rutas />
            </ConfirmarProvider>
          </AuthProvider>
        </BrowserRouter>
        <Toaster position="top-center" toastOptions={{ className: 'text-sm font-medium', duration: 3500 }} />
      </QueryClientProvider>
    </LimiteError>
  );
}

export default App;
