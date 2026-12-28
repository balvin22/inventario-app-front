import { Loader2 } from 'lucide-react';

export default function BotonGuardar({ guardando, children = 'Guardar' }) {
    return (
        <button type="submit" disabled={guardando} className="btn btn-primario w-full">
            {guardando && <Loader2 size={18} className="animate-spin" aria-hidden="true" />} {children}
        </button>
    );
}
