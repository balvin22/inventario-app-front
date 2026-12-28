import { Pencil, Trash2 } from 'lucide-react';

export default function Acciones({ de, onEdit, onDelete }) {
    return (
        <span className="inline-flex shrink-0">
            {onEdit && <button type="button" onClick={onEdit} className="btn-icono" title="Editar" aria-label={`Editar ${de}`}><Pencil size={17} /></button>}
            {onDelete && <button type="button" onClick={onDelete} className="btn-icono hover:bg-red-50 hover:text-red-700" title="Eliminar" aria-label={`Eliminar ${de}`}><Trash2 size={17} /></button>}
        </span>
    );
}
