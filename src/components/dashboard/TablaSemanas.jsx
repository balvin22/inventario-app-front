import { COLUMNA_FIJA, CeldaProducto, CeldaSaldo, EntradasSalidas } from './Celdas';

export default function TablaSemanas({ semanas, filas }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 [&_tr:not(:last-child)>*]:border-b [&_thead_th]:border-b [&_*]:border-stone-200">
                <thead className="bg-stone-50">
                    <tr>
                        <th scope="col" className={`th bg-stone-50 ${COLUMNA_FIJA}`}>Producto</th>
                        <th scope="col" className="th text-right border-r">Saldo del periodo</th>
                        {semanas.map((n) => <th key={n} scope="col" className="th text-right">Semana {n}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {filas.map((fila) => (
                        <tr key={fila.producto_id} className="group hover:bg-stone-50">
                            <CeldaProducto fila={fila} />
                            <CeldaSaldo valores={fila.resumen} />
                            {semanas.map((n) => {
                                // El grano se controla por periodo, no por semana
                                const celda = fila.categoria === 'grano' ? null : fila.semanas[n];
                                return (
                                    <td key={n} className="td text-right">
                                        {celda && (celda.entradas > 0 || celda.salidas > 0)
                                            ? <EntradasSalidas {...celda} />
                                            : <span className="text-stone-300" aria-label="Sin movimientos">–</span>}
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
