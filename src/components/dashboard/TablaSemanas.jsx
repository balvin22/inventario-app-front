import { conSigno, formatearNumero } from '../../lib/formato';
import { COLUMNA_FIJA, CeldaProducto, EntradasSalidas, Equivalencia } from './Celdas';

const Vacia = () => <span className="text-stone-300" aria-label="Sin movimientos">–</span>;

/** Cada fila cuadra a la vista: saldo inicial + entradas − salidas ± ajustes = saldo final. */
export default function TablaSemanas({ semanas, filas }) {
    const conAjustes = filas.some((f) => f.resumen.ajustes);
    return (
        <div className="overflow-x-auto" role="region" aria-label="Saldos por producto" tabIndex={0}>
            <table className="w-full border-separate border-spacing-0 [&_tr:not(:last-child)>*]:border-b [&_thead_th]:border-b [&_*]:border-stone-200">
                <thead className="bg-stone-50">
                    <tr>
                        <th scope="col" className={`th bg-stone-50 ${COLUMNA_FIJA}`}>Producto</th>
                        <th scope="col" className="th text-right">Saldo inicial</th>
                        <th scope="col" className="th text-right">Entradas</th>
                        <th scope="col" className="th text-right">Salidas</th>
                        {conAjustes && <th scope="col" className="th text-right">Ajustes</th>}
                        <th scope="col" className={`th text-right ${semanas.length ? 'border-r' : ''}`}>Saldo final</th>
                        {semanas.map((n) => <th key={n} scope="col" className="th text-right">Semana {n}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {filas.map((fila) => {
                        const { inicial, entradas, salidas, ajustes, final } = fila.resumen;
                        return (
                            <tr key={fila.producto_id} className="group hover:bg-stone-50">
                                <CeldaProducto fila={fila} />
                                <td className="td text-right text-stone-600">{formatearNumero(inicial)}</td>
                                <td className="td text-right text-emerald-700">{entradas > 0 ? `+${formatearNumero(entradas)}` : <Vacia />}</td>
                                <td className="td text-right text-stone-600">{salidas > 0 ? `−${formatearNumero(salidas)}` : <Vacia />}</td>
                                {conAjustes && <td className="td text-right text-sky-800">{ajustes ? conSigno(ajustes) : <Vacia />}</td>}
                                <td className={`td text-right text-base font-bold bg-stone-50/70 ${semanas.length ? 'border-r' : ''} ${final < -0.0001 ? 'text-red-700' : ''}`}>{formatearNumero(final)}<Equivalencia total={final} producto={fila} /></td>
                                {semanas.map((n) => {
                                    // El grano se controla por periodo, no por semana
                                    const celda = fila.categoria === 'grano' ? null : fila.semanas[n];
                                    return (
                                        <td key={n} className="td text-right">
                                            {celda && (celda.entradas > 0 || celda.salidas > 0) ? <EntradasSalidas {...celda} /> : <Vacia />}
                                        </td>
                                    );
                                })}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
