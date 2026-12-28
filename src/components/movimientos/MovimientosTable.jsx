import { ArrowDownLeft, ArrowUpRight, Truck, User } from 'lucide-react';
import { formatearFecha, formatearHora, formatearNumero } from '../../lib/formato';
import { contar, redondear } from '../../lib/unidades';
import Acciones from '../ui/Acciones';

function Tipo({ tipo }) {
    const entrada = tipo === 'entrada';
    const Icono = entrada ? ArrowDownLeft : ArrowUpRight;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium ${entrada ? 'bg-emerald-100 text-emerald-800' : 'bg-orange-100 text-orange-800'}`}>
            <Icono size={14} aria-hidden="true" /> {entrada ? 'Entrada' : 'Salida'}
        </span>
    );
}

function ComoSeConto({ m }) {
    if (!m.empaque_nombre) return null;
    const sueltas = redondear(m.cantidad - m.empaque_cantidad * m.empaque_unidades);
    return (
        <span className="block text-xs font-normal text-stone-600 whitespace-nowrap">
            {contar(m.empaque_cantidad, m.empaque_nombre)} × {formatearNumero(m.empaque_unidades)}{sueltas > 0 && ` + ${formatearNumero(sueltas)}`}
        </span>
    );
}

function Destino({ m }) {
    if (m.tipo === 'entrada') return <span className="text-stone-500">Ingreso a bodega</span>;
    const [Icono, texto] = m.destino_tipo === 'tercero' ? [User, m.nota_terceros] : [Truck, m.ruta_nombre];
    if (!texto) return <span className="text-stone-500">Sin destino</span>;
    return <span className="inline-flex items-start gap-1.5"><Icono size={16} className="shrink-0 mt-0.5 text-stone-400" aria-hidden="true" /><span className="wrap-anywhere">{texto}</span></span>;
}

export default function MovimientosTable({ movimientos, onEdit, onDelete, getProdName, getPeriodoName }) {
    return (
        <table className="block md:table w-full">
            <thead className="hidden md:table-header-group bg-stone-50 border-b border-stone-200">
                <tr>
                    <th scope="col" className="th">Fecha</th>
                    <th scope="col" className="th">Producto</th>
                    <th scope="col" className="th">Tipo</th>
                    <th scope="col" className="th text-right">Cantidad</th>
                    <th scope="col" className="th w-1/3">Destino</th>
                    <th scope="col" className="th text-right">Acciones</th>
                </tr>
            </thead>
            <tbody className="block md:table-row-group divide-y divide-stone-200">
                {/* En móvil cada fila se ordena como una ficha */}
                {movimientos.map((m) => {
                    const producto = getProdName(m.producto_id);
                    return (
                        <tr key={m.id} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 p-4 md:p-0 md:table-row hover:bg-stone-50 md:[&>*]:px-4 md:[&>*]:py-3 text-sm">
                            <td className="col-span-2 row-start-3 whitespace-nowrap text-stone-600">
                                {formatearFecha(m.fecha)}
                                <span className="md:block md:text-xs text-stone-500"><span className="md:hidden"> · </span>{formatearHora(m.fecha)}{getPeriodoName(m.periodo_id) && ` · ${getPeriodoName(m.periodo_id)}`}</span>
                            </td>
                            <th scope="row" className="col-start-1 row-start-1 text-left font-medium text-base md:text-sm">{producto}</th>
                            <td className="col-start-1 row-start-2"><Tipo tipo={m.tipo} /></td>
                            <td className="col-start-2 row-start-1 text-right text-lg md:text-base font-bold">{formatearNumero(m.cantidad)}<ComoSeConto m={m} /></td>
                            <td className="col-start-1 row-start-4">
                                <Destino m={m} />
                                {m.usuario_nombre && <span className="block mt-0.5 text-xs text-stone-500">Registró: {m.usuario_nombre}</span>}
                            </td>
                            <td className="col-start-2 row-start-4 self-end text-right whitespace-nowrap">
                                <Acciones de={`movimiento de ${producto}`} onEdit={() => onEdit(m)} onDelete={onDelete && (() => onDelete(m))} />
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
