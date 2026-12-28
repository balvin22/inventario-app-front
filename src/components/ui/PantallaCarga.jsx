import { Loader2 } from 'lucide-react';
import { useEspera } from '../../lib/useEspera';

export default function PantallaCarga() {
    const tarda = useEspera(true);
    return (
        <div role="status" className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6 text-center">
            <Loader2 size={36} className="animate-spin text-marca-600" aria-hidden="true" />
            <p className="text-stone-600">{tarda ? 'Iniciando el servidor. Puede tardar hasta un minuto…' : 'Cargando…'}</p>
        </div>
    );
}
