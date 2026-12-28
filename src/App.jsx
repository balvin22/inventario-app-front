import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthProvider from './context/AuthProvider';
import { useAuth } from './context/AuthContext';
import Layout from './layouts/Layout';
import Login from './pages/Login';
import Productos from './pages/Productos';
import Movimientos from './pages/Movimientos';
import Configuracion from './pages/Configuracion';
import Dashboard from './pages/Dashboard';

function Rutas() {
  const { usuario, estado, esAdmin, reintentar } = useAuth();

  if (estado === 'cargando') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={40} className="animate-spin text-blue-600" />
      </div>
    );
  }

  if (estado === 'sin_conexion') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-slate-600">
        <p>No se pudo conectar con el servidor.</p>
        <button onClick={reintentar} className="bg-blue-600 text-white px-5 py-2 rounded-xl font-medium">Reintentar</button>
      </div>
    );
  }

  if (!usuario) return <Login />;

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="productos" element={<Productos />} />
        <Route path="movimientos" element={<Movimientos />} />
        <Route path="configuracion" element={esAdmin ? <Configuracion /> : <Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Rutas />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
