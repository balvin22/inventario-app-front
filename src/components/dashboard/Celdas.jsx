import { conSigno, formatearNumero } from '../../lib/formato';
import { estaActivo } from '../../lib/estados';
import { equivalencias, presentacion } from '../../lib/unidades';
import { IconoCategoria } from '../ui/Categoria';
import Inactivo from '../ui/Inactivo';

export const COLUMNA_FIJA = 'sticky left-0 z-10 border-r border-stone-200';

export function CeldaProducto({ fila }) {
    return (
        <th scope="row" className={`td text-left font-medium bg-white group-hover:bg-stone-50 ${COLUMNA_FIJA}`}>
            <span className="flex items-center gap-3 w-32 sm:w-auto sm:min-w-64">
                <span className="hidden sm:block"><IconoCategoria id={fila.categoria} /></span>
                <span className="wrap-break-word min-w-0">{fila.nombre}{!estaActivo(fila) && <> <Inactivo /></>}{presentacion(fila) && <span className="block text-xs font-normal text-stone-500">{presentacion(fila)}</span>}</span>
            </span>
        </th>
    );
}

export function EntradasSalidas({ entradas, salidas, ajustes }) {
    return (
        <span className="flex justify-end gap-2 text-xs">
            {entradas > 0 && <span className="text-emerald-700">+{formatearNumero(entradas)}</span>}
            {salidas > 0 && <span className="text-stone-500">−{formatearNumero(salidas)}</span>}
            {Boolean(ajustes) && <span className="text-sky-800 whitespace-nowrap">Ajuste {conSigno(ajustes)}</span>}
        </span>
    );
}

/** Lo mismo dicho en empaques y en peso o volumen; en negativo, lo que hace falta. */
export function Equivalencia({ total, producto }) {
    return equivalencias(total, producto)
        .map((texto) => <span key={texto} className={`block text-xs font-normal whitespace-nowrap ${total < 0 ? 'text-red-700' : 'text-stone-600'}`}>{texto}</span>);
}

export function CeldaSaldo({ producto, valores, minimo }) {
    const bajo = minimo && valores.balance > 0.0001 && valores.balance <= minimo;
    return (
        <td className="td text-right bg-stone-50/70 border-r border-stone-200">
            <span className={`block text-base font-bold ${valores.balance < -0.0001 ? 'text-red-700' : ''}`}>{formatearNumero(valores.balance)}</span>
            <Equivalencia total={valores.balance} producto={producto} />
            {bajo && <span className="block text-xs font-medium text-orange-800">Por agotarse · mínimo {formatearNumero(minimo)}</span>}
            <EntradasSalidas {...valores} />
        </td>
    );
}
