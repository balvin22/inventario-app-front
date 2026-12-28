import { formatearNumero } from '../../lib/formato';

const ESTADOS = [
    { id: '', clave: 'total', texto: 'Todos', punto: 'bg-stone-400' },
    { id: 'disponible', clave: 'disponible', texto: 'Con existencias', punto: 'bg-emerald-600' },
    { id: 'agotado', clave: 'agotado', texto: 'En cero', punto: 'bg-amber-500' },
    { id: 'negativo', clave: 'negativo', texto: 'En negativo', punto: 'bg-red-600' },
];

/** Situación del inventario. Cada cifra filtra la tabla. */
export default function ResumenStock({ resumen, estado, onEstado }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {ESTADOS.map(({ id, clave, texto, punto }) => (
                <button key={clave} type="button" aria-pressed={estado === id} onClick={() => onEstado(id)}
                    className="tarjeta p-4 text-left transition-colors hover:border-stone-400 aria-pressed:border-marca-600 aria-pressed:bg-marca-50 aria-pressed:ring-1 aria-pressed:ring-marca-600">
                    <span className={`block text-3xl font-bold tabular-nums ${clave === 'negativo' && resumen.negativo ? 'text-red-700' : ''}`}>{formatearNumero(resumen[clave])}</span>
                    <span className="flex items-center gap-2 mt-1 text-sm text-stone-600"><span className={`size-2 rounded-full ${punto}`} />{texto}</span>
                </button>
            ))}
        </div>
    );
}
