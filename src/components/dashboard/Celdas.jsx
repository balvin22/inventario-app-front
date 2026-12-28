import { formatearNumero } from '../../lib/formato';
import { IconoCategoria } from '../ui/Categoria';

export const COLUMNA_FIJA = 'sticky left-0 z-10 border-r border-stone-200';

export function CeldaProducto({ fila }) {
    return (
        <th scope="row" className={`td text-left font-medium bg-white group-hover:bg-stone-50 ${COLUMNA_FIJA}`}>
            <span className="flex items-center gap-3 w-32 sm:w-auto sm:min-w-64">
                <span className="hidden sm:block"><IconoCategoria id={fila.categoria} /></span>
                <span className="wrap-break-word min-w-0">{fila.nombre}{fila.unidad && <span className="font-normal text-stone-500"> ({fila.unidad})</span>}</span>
            </span>
        </th>
    );
}

export function EntradasSalidas({ entradas, salidas }) {
    return (
        <span className="flex justify-end gap-2 text-xs">
            {entradas > 0 && <span className="text-emerald-700">+{formatearNumero(entradas)}</span>}
            {salidas > 0 && <span className="text-stone-500">−{formatearNumero(salidas)}</span>}
        </span>
    );
}

export function CeldaSaldo({ valores, minimo }) {
    const bajo = minimo && valores.balance > 0.0001 && valores.balance <= minimo;
    return (
        <td className="td text-right bg-stone-50/70 border-r border-stone-200">
            <span className={`block text-base font-bold ${valores.balance < -0.0001 ? 'text-red-700' : ''}`}>{formatearNumero(valores.balance)}</span>
            {bajo && <span className="block text-xs font-medium text-orange-800">Por agotarse · mínimo {formatearNumero(minimo)}</span>}
            <EntradasSalidas {...valores} />
        </td>
    );
}
