import { Plus, Trash2, Wand2 } from 'lucide-react';
import { EMPAQUES, MEDIDAS, UNIDADES, contar, enPlural, leerDescripcion, medidaTotal, presentacion } from '../../lib/unidades';
import Campo from '../ui/Campo';

// Un valor guardado que no esté en la lista se sigue mostrando
const opciones = (lista, actual) => [...new Set([...Object.keys(lista), ...(actual ? [actual] : [])])];

/** Qué es una unidad del producto y en qué empaques puede venir. */
export default function Presentacion({ datos, cambiar }) {
    const { unidad, contenido, contenido_medida: medida, empaques } = datos;
    const cambiarEmpaque = (i, cambios) => cambiar({ empaques: empaques.map((e, j) => (i === j ? { ...e, ...cambios } : e)) });
    const propuesta = !contenido && empaques.length === 0 ? leerDescripcion(datos.descripcion) : null;
    const varias = enPlural(unidad || 'unidad');

    return (
        <fieldset className="space-y-4 p-4 rounded-xl border border-stone-200 bg-stone-50">
            <legend className="px-1.5 text-sm font-semibold">Presentación</legend>

            {propuesta && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-marca-100 text-sm text-marca-900">
                    <span>En la descripción dice: <b className="font-semibold">{presentacion(propuesta)}</b></span>
                    <button type="button" onClick={() => cambiar(propuesta)} className="btn btn-claro min-h-9"><Wand2 size={16} aria-hidden="true" /> Usar</button>
                </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-[1.2fr_1fr_1fr] gap-3">
                <Campo etiqueta="Se cuenta por" className="col-span-2 sm:col-span-1">
                    <select name="unidad" value={unidad} onChange={(e) => cambiar({ unidad: e.target.value })} className="campo">
                        <option value="">Sin definir</option>
                        {opciones(UNIDADES, unidad).map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                </Campo>
                <Campo etiqueta="Cada una trae">
                    <input type="number" name="contenido" inputMode="decimal" step="any" min="0.001" placeholder="Ej.: 500" value={contenido}
                        onChange={(e) => cambiar({ contenido: e.target.value, contenido_medida: medida || 'g' })} onWheel={(e) => e.currentTarget.blur()} className="campo" />
                </Campo>
                <Campo etiqueta="Medida">
                    <select name="contenido_medida" value={medida || 'g'} onChange={(e) => cambiar({ contenido_medida: e.target.value })} className="campo">
                        {Object.entries(MEDIDAS).map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}
                    </select>
                </Campo>
            </div>

            <div className="space-y-2">
                <p className="text-sm font-medium text-stone-700">Empaques en que puede venir <span className="font-normal text-stone-500">(opcional)</span></p>
                {empaques.map((e, i) => (
                    <div key={i} className="flex items-center gap-2">
                        <select aria-label={`Empaque ${i + 1}`} required value={e.nombre} onChange={(ev) => cambiarEmpaque(i, { nombre: ev.target.value })} className="campo flex-1 min-w-0">
                            {opciones(EMPAQUES, e.nombre).map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                        <span className="text-stone-600">×</span>
                        <input type="number" aria-label={`Cantidad por empaque ${i + 1}`} required inputMode="decimal" step="any" min="0.001" placeholder="24" value={e.unidades}
                            onChange={(ev) => cambiarEmpaque(i, { unidades: ev.target.value })} onWheel={(ev) => ev.currentTarget.blur()} className="campo w-24 shrink-0" />
                        <span className="hidden sm:block w-20 text-sm text-stone-600 truncate">{varias}</span>
                        <button type="button" onClick={() => cambiar({ empaques: empaques.filter((_, j) => j !== i) })} className="btn-icono shrink-0" aria-label={`Quitar empaque ${i + 1}`}><Trash2 size={17} /></button>
                    </div>
                ))}
                {empaques.filter((e) => Number(e.unidades) > 0).map((e, i) => (
                    <p key={i} className="text-sm text-stone-600">
                        1 {e.nombre} = {contar(Number(e.unidades), unidad)}{contenido && ` = ${medidaTotal(Number(e.unidades), { contenido: Number(contenido), contenido_medida: medida || 'g' })}`}
                    </p>
                ))}
                <button type="button" onClick={() => cambiar({ empaques: [...empaques, { nombre: empaques.at(-1)?.nombre ?? 'caja', unidades: '' }] })} className="btn btn-claro min-h-9"><Plus size={16} aria-hidden="true" /> Añadir empaque</button>
                {empaques.length > 1 && <p className="text-sm text-stone-600">El primero es el habitual: con él se muestran las existencias en Stock.</p>}
            </div>
            <p className="text-sm text-stone-600">«Se cuenta por» debe ser la unidad en la que ya registras este producto. Las cantidades guardadas no se convierten.</p>
        </fieldset>
    );
}
