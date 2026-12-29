import { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { mensajeError } from '../lib/formato';
import { useEspera } from '../lib/useEspera';
import Bodega from '../components/Bodega';
import Campo from '../components/ui/Campo';
import Credito from '../components/ui/Credito';
import Logo from '../components/ui/Logo';

export default function Login() {
    const { iniciarSesion } = useAuth();
    const [datos, setDatos] = useState({ usuario: '', password: '' });
    const [verClave, setVerClave] = useState(false);
    const [mayusculas, setMayusculas] = useState(false);
    const [error, setError] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [despertando, setDespertando] = useState(true);
    const tarda = useEspera(enviando || despertando);

    // El servidor se apaga sin uso: se le avisa al abrir la página para que vaya arrancando
    useEffect(() => {
        let vigente = true;
        api.get('/').catch(() => {}).finally(() => { if (vigente) setDespertando(false); });
        return () => { vigente = false; };
    }, []);

    const cambiar = (campo) => (e) => {
        setDatos({ ...datos, [campo]: e.target.value });
        setError('');
    };
    const vigilarMayusculas = (e) => setMayusculas(e.getModifierState?.('CapsLock') ?? false);

    const enviar = async (e) => {
        e.preventDefault();
        setError('');
        setEnviando(true);
        try {
            await iniciarSesion(datos.usuario, datos.password);
        } catch (fallo) {
            setError(mensajeError(fallo, 'No se pudo iniciar sesión. Revisa los datos.'));
            setEnviando(false);
        }
    };

    return (
        <div className="min-h-dvh flex flex-col lg:grid lg:grid-cols-[1.1fr_1fr] bg-white">
            <div className="relative flex flex-col overflow-hidden lg:sticky lg:top-0 lg:h-dvh bg-marca-900 text-white">
                <div className="p-6 lg:p-12">
                    <Logo className="lg:text-xl" />
                    <p className="hidden lg:block mt-10 max-w-md text-4xl font-bold leading-tight tracking-tight">Granos, galería y aseo en un solo inventario</p>
                    <p className="hidden lg:block mt-4 max-w-sm text-marca-100">Entradas, salidas y existencias por periodo, semana y ruta.</p>
                </div>
                <Bodega soloGrano className="lg:hidden w-full h-auto max-h-56" />
                <Bodega className="hidden lg:block w-full flex-1 min-h-0 overflow-visible" />
            </div>

            <main className="flex-1 flex flex-col items-center px-6 pt-10 pb-6">
                <form onSubmit={enviar} className="w-full max-w-sm mb-auto lg:mt-auto space-y-5">
                    <div className="mb-8">
                        <h1 className="text-3xl font-bold tracking-tight">Inicia sesión</h1>
                        <p className="mt-2 text-stone-600">Usa la cuenta que te dio el administrador.</p>
                    </div>

                    <Campo etiqueta="Usuario">
                        <input required autoFocus autoComplete="username" autoCapitalize="none" spellCheck="false" className="campo min-h-12"
                            value={datos.usuario} onChange={cambiar('usuario')} aria-invalid={Boolean(error)} />
                    </Campo>

                    <div className="relative">
                        <Campo etiqueta="Contraseña">
                            <input type={verClave ? 'text' : 'password'} required autoComplete="current-password" className="campo min-h-12 pr-12"
                                value={datos.password} onChange={cambiar('password')} onKeyUp={vigilarMayusculas} aria-invalid={Boolean(error)} />
                        </Campo>
                        <button type="button" onClick={() => setVerClave(!verClave)} className="btn-icono absolute right-1 top-[1.9rem]"
                            aria-label={verClave ? 'Ocultar clave' : 'Mostrar clave'} aria-pressed={verClave}>
                            {verClave ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                        {mayusculas && <p className="mt-1.5 text-sm text-amber-800">Bloq Mayús está activado.</p>}
                    </div>

                    {error && (
                        <p role="alert" className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 text-sm text-red-800">
                            <AlertCircle size={18} className="shrink-0" aria-hidden="true" /> {error}
                        </p>
                    )}

                    <button disabled={enviando} className="btn btn-primario w-full min-h-12 text-base">
                        {enviando && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                        {enviando ? 'Entrando…' : 'Entrar'}
                    </button>

                    <p role="status" className="min-h-10 text-sm text-stone-600">
                        {tarda && 'El servidor se está iniciando. Puede tardar hasta un minuto; no cierres la página.'}
                    </p>
                </form>
                <Credito className="pt-6 text-stone-500" />
            </main>
        </div>
    );
}
