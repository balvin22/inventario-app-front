import { useState } from 'react';
import { formatearNumero, plural } from '../../lib/formato';
import { datosCategoria } from '../../lib/categorias';

/** Suma las salidas de cada producto. semanas: { "1": [{ producto, categoria, cantidad }] } */
const agrupar = (semanas, elegida) => {
    const totales = new Map();
    const salidas = elegida ? semanas[elegida] ?? [] : Object.values(semanas).flat();
    salidas.forEach(({ producto, categoria, cantidad }) => {
        const previo = totales.get(producto) ?? { producto, categoria, cantidad: 0 };
        totales.set(producto, { ...previo, cantidad: previo.cantidad + cantidad });
    });
    return [...totales.values()].sort((a, b) => a.producto.localeCompare(b.producto, 'es'));
};

function Destino({ nombre, semanas, conSemanas }) {
    const [semana, setSemana] = useState('');
    const productos = agrupar(semanas, semana);

    return (
        <article className="tarjeta flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-stone-200">
                <div className="min-w-0">
                    <h3 className="font-semibold wrap-break-word">{nombre}</h3>
                    <p className="text-sm text-stone-600">{plural(productos.length, 'producto', 'productos')}</p>
                </div>
                {conSemanas && (
                    <select aria-label={`Semana de ${nombre}`} value={semana} onChange={(e) => setSemana(e.target.value)} className="campo w-auto min-h-9 py-1">
                        <option value="">Todas</option>
                        {Object.keys(semanas).sort((a, b) => a - b).map((n) => <option key={n} value={n}>Semana {n}</option>)}
                    </select>
                )}
            </div>
            <ul className="px-4 py-2 max-h-72 overflow-y-auto divide-y divide-stone-100" tabIndex={0} aria-label={`Productos de ${nombre}`}>
                {productos.map(({ producto, categoria, cantidad }) => (
                    <li key={producto} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="flex items-center gap-2 min-w-0">
                            <span className={`size-2.5 shrink-0 rounded-full ${datosCategoria(categoria).color}`} title={datosCategoria(categoria).nombre} />
                            <span className="truncate" title={producto}>{producto}</span>
                        </span>
                        <span className="font-semibold tabular-nums">{formatearNumero(cantidad)}</span>
                    </li>
                ))}
            </ul>
        </article>
    );
}

export default function ResumenRutas({ titulo, destinos = {}, conSemanas }) {
    const nombres = Object.keys(destinos).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    if (nombres.length === 0) return null;

    return (
        <section>
            <h2 className="mb-3 text-lg font-semibold">{titulo}</h2>
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {nombres.map((nombre) => <Destino key={nombre} nombre={nombre} semanas={destinos[nombre]} conSemanas={conSemanas} />)}
            </div>
        </section>
    );
}
