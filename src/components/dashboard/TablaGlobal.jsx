import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatearNumero } from '../../lib/formato';
import { COLUMNA_FIJA, CeldaProducto, CeldaSaldo, EntradasSalidas } from './Celdas';

export default function TablaGlobal({ periodos, filas, conMinimo }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 [&_tr:not(:last-child)>*]:border-b [&_thead_th]:border-b [&_*]:border-stone-200">
                <thead className="bg-stone-50">
                    <tr>
                        <th scope="col" className={`th bg-stone-50 ${COLUMNA_FIJA}`}>Producto</th>
                        <th scope="col" className="th text-right border-r">Existencias</th>
                        {periodos.map((p) => (
                            <th key={p.id} scope="col" className="th text-right">
                                <Link to={`/periodos/${p.id}`} title={`Ver el detalle de ${p.nombre}`} className="inline-flex items-center gap-0.5 py-1 text-marca-700 underline-offset-4 hover:underline">
                                    {p.nombre} <ChevronRight size={14} aria-hidden="true" />
                                </Link>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {filas.map((fila) => (
                        <tr key={fila.producto_id} className="group hover:bg-stone-50">
                            <CeldaProducto fila={fila} />
                            <CeldaSaldo producto={fila} valores={fila.global} minimo={conMinimo ? fila.stock_minimo : null} />
                            {periodos.map((p) => {
                                const celda = fila.periodos[p.id];
                                const hayMovimiento = celda && (celda.entradas > 0 || celda.salidas > 0 || celda.ajustes);
                                return (
                                    <td key={p.id} className="td text-right">
                                        {hayMovimiento ? (
                                            <>
                                                <span className="block font-medium">{formatearNumero(celda.balance)}</span>
                                                <EntradasSalidas {...celda} />
                                            </>
                                        ) : <span className="text-stone-300" aria-label="Sin movimientos">–</span>}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
