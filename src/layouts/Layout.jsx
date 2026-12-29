import { Suspense, useEffect, useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ArrowLeftRight, Settings, LogOut, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import CambiarPassword from '../components/CambiarPassword';
import { nombreRol } from '../lib/roles';
import Credito from '../components/ui/Credito';
import Logo from '../components/ui/Logo';
import LimiteError from '../components/ui/LimiteError';

const SECCIONES = [
    { to: '/', icono: LayoutDashboard, texto: 'Stock' },
    { to: '/productos', icono: Package, texto: 'Productos' },
    { to: '/movimientos', icono: ArrowLeftRight, texto: 'Movimientos' },
    { to: '/configuracion', icono: Settings, texto: 'Configuración', gestion: true },
];

function Usuario({ compacto }) {
    const { usuario, cerrarSesion } = useAuth();
    const [cambiando, setCambiando] = useState(false);
    return (
        <div className="flex items-center min-w-0">
            {!compacto && (
                <>
                    <span aria-hidden="true" className="flex items-center justify-center size-8 shrink-0 mr-2 rounded-full bg-marca-700 text-sm font-semibold">
                        {usuario.nombre.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex-1 min-w-0">
                        <span className="line-clamp-2 wrap-anywhere text-sm leading-tight font-medium">{usuario.nombre}</span>
                        <span className="block text-xs text-marca-200">{nombreRol(usuario.rol)}</span>
                    </span>
                </>
            )}
            <button type="button" onClick={() => setCambiando(true)} title="Cambiar contraseña" aria-label="Cambiar contraseña" className="flex items-center justify-center size-10 lg:size-8 shrink-0 rounded-lg text-marca-200 transition-colors hover:bg-marca-800 hover:text-white">
                <KeyRound size={18} />
            </button>
            <button type="button" onClick={cerrarSesion} title="Cerrar sesión" aria-label="Cerrar sesión" className="flex items-center justify-center size-10 lg:size-8 shrink-0 rounded-lg text-marca-200 transition-colors hover:bg-marca-800 hover:text-white">
                <LogOut size={18} />
            </button>
            {cambiando && <CambiarPassword onClose={() => setCambiando(false)} />}
        </div>
    );
}

export default function Layout() {
    const { puedeGestionar } = useAuth();
    const { pathname } = useLocation();
    const secciones = SECCIONES.filter((s) => puedeGestionar || !s.gestion);

    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

    return (
        <div className="min-h-dvh lg:pl-60">
            <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 btn btn-primario">Ir al contenido</a>

            {/* Escritorio: menú lateral */}
            <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 w-60 p-4 bg-marca-900 text-white">
                <Logo className="px-2 py-3" />
                <nav aria-label="Principal" className="flex flex-col gap-1 mt-6">
                    {secciones.map(({ to, icono: Icono, texto }) => (
                        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 min-h-11 px-3 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-marca-700 text-white' : 'text-marca-100 hover:bg-marca-800'}`}>
                            <Icono size={18} aria-hidden="true" /> {texto}
                        </NavLink>
                    ))}
                </nav>
                <div className="mt-auto pt-4 border-t border-marca-700"><Usuario /></div>
                <Credito className="mt-3 px-1 text-marca-200" />
            </aside>

            {/* Móvil y tableta: barra superior y menú inferior */}
            <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between pl-4 pr-2 py-1.5 bg-marca-900 text-white">
                <Logo /> <Usuario compacto />
            </header>
            <nav aria-label="Principal" className="lg:hidden fixed inset-x-0 bottom-0 z-40 flex bg-white border-t border-stone-200 pb-[env(safe-area-inset-bottom)]">
                {secciones.map(({ to, icono: Icono, texto }) => (
                    <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex-1 flex flex-col items-center gap-1 py-2 text-xs font-medium ${isActive ? 'text-marca-700' : 'text-stone-500'}`}>
                        {({ isActive }) => (
                            <>
                                <span className={`px-4 py-1 rounded-full ${isActive ? 'bg-marca-100' : ''}`}><Icono size={20} aria-hidden="true" /></span>
                                {texto}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            <main id="contenido" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 lg:pt-8 pb-28 lg:pb-12">
                <LimiteError key={pathname}>
                    <Suspense fallback={<div role="status" aria-label="Cargando" className="h-40 rounded-xl bg-stone-200/60 animate-pulse" />}>
                        <Outlet />
                    </Suspense>
                </LimiteError>
            </main>
        </div>
    );
}
