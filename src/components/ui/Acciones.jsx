import { Ban, Pencil, RotateCcw, Trash2 } from 'lucide-react';

const ROJO = 'hover:bg-red-50 hover:text-red-700';

/** quitar y recuperar: { texto, accion }. Nombran lo que se puede deshacer: anular y restaurar, desactivar y reactivar. */
export default function Acciones({ de, onEdit, onDelete, quitar, recuperar }) {
    const botones = [
        onEdit && ['Editar', onEdit, Pencil, ''],
        quitar && [quitar.texto, quitar.accion, Ban, ROJO],
        recuperar && [recuperar.texto, recuperar.accion, RotateCcw, ''],
        onDelete && ['Eliminar', onDelete, Trash2, ROJO],
    ].filter(Boolean);
    return (
        <span className="inline-flex shrink-0">
            {botones.map(([texto, accion, Icono, estilo]) => (
                <button key={texto} type="button" onClick={accion} className={`btn-icono ${estilo}`} title={texto} aria-label={`${texto} ${de}`}><Icono size={17} /></button>
            ))}
        </span>
    );
}
