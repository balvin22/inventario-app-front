import { claveEmpaque, contar, enPlural, medidaTotal, textoEmpaque } from '../../lib/unidades';
import Campo from '../ui/Campo';

/** Cantidad en unidades o por empaques. datos: { cantidad, empaque, sueltas }; empaque es una claveEmpaque o ''. */
export default function CampoCantidad({ producto, empaques, datos, total, cambiar }) {
    const elegido = empaques.find((e) => claveEmpaque(e) === datos.empaque);
    const numero = { type: 'number', inputMode: 'decimal', onWheel: (e) => e.currentTarget.blur(), className: 'campo' };
    const unidad = producto?.unidad;

    return (
        <div className="space-y-2">
            <div className={`grid gap-3 ${empaques.length ? `grid-cols-2 ${elegido ? 'sm:grid-cols-[1fr_1.4fr_1fr]' : ''}` : ''}`}>
                <Campo etiqueta="Cantidad">
                    <input {...numero} name="cantidad" required step={elegido ? 1 : 0.01} min={elegido ? 1 : 0.01} value={datos.cantidad} onChange={(e) => cambiar({ cantidad: e.target.value })} />
                </Campo>
                {empaques.length > 0 && (
                    <Campo etiqueta="Contada en">
                        <select name="empaque" value={datos.empaque} onChange={(e) => cambiar({ empaque: e.target.value, sueltas: '' })} className="campo">
                            <option value="">{enPlural(unidad || 'unidad')}</option>
                            {empaques.map((e) => <option key={claveEmpaque(e)} value={claveEmpaque(e)}>{textoEmpaque(e)}</option>)}
                        </select>
                    </Campo>
                )}
                {elegido && (
                    <Campo etiqueta="Más sueltas" className="col-span-2 sm:col-span-1">
                        <input {...numero} name="sueltas" step="0.01" min="0" placeholder="0" value={datos.sueltas} onChange={(e) => cambiar({ sueltas: e.target.value })} />
                    </Campo>
                )}
            </div>
            {total > 0 && (elegido || producto?.contenido) && (
                <p aria-live="polite" className="text-sm text-stone-600">
                    Total: <b className="font-semibold text-stone-900">{contar(total, unidad)}</b>{producto?.contenido && ` (${medidaTotal(total, producto)})`}
                </p>
            )}
        </div>
    );
}
