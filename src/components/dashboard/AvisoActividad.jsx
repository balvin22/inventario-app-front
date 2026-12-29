import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDatos } from '../../api/consultas';
import { useAuth } from '../../context/AuthContext';
import { plural } from '../../lib/formato';

const ENLACE = 'font-medium underline underline-offset-4';

/** Para el administrador: quién ajustó, anuló o desactivó algo esta semana. Si nadie lo hizo, no ocupa espacio. */
export default function AvisoActividad() {
    const { esAdmin } = useAuth();
    const { data: personas = [] } = useDatos('/historial/resumen', undefined, { enabled: esAdmin });
    if (!esAdmin || personas.length === 0) return null;
    return (
        <section aria-label="Actividad para revisar" className="flex items-start gap-3 p-4 rounded-xl bg-amber-100 text-amber-900">
            <ShieldAlert size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
                <h2 className="font-semibold">Para revisar: últimos 7 días</h2>
                <ul className="mt-1 text-sm space-y-0.5">
                    {personas.map(({ nombre, ajustes, anulaciones, desactivaciones }, i) => (
                        <li key={i} className="wrap-anywhere">
                            {nombre}: {[ajustes && plural(ajustes, 'ajuste', 'ajustes'), anulaciones && plural(anulaciones, 'anulación', 'anulaciones'), desactivaciones && plural(desactivaciones, 'desactivación', 'desactivaciones')].filter(Boolean).join(', ')}
                        </li>
                    ))}
                </ul>
                <p className="flex flex-wrap gap-x-5 mt-2 text-sm">
                    <Link to="/movimientos?tipo=ajuste" className={ENLACE}>Ver ajustes</Link>
                    <Link to="/movimientos?estado=anulado" className={ENLACE}>Ver anulados</Link>
                    <Link to="/configuracion?seccion=historial" className={ENLACE}>Ver historial</Link>
                </p>
            </div>
        </section>
    );
}
