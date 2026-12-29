import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAccion, useDatos, usePeriodoReciente, usePeriodos, useProductosTodos, useSemanas } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { CATEGORIAS } from '../lib/categorias';
import { aFechaLocalInput, formatearNumero, nuevoEnvio, plural } from '../lib/formato';
import { claveSueltas, contar, desglose, equivalencias, errorCasillas, hayEscrito, medidaTotal, redondear, sumarCasillas } from '../lib/unidades';
import { elegibles } from '../lib/estados';
import { useBorrador } from '../lib/useBorrador';
import Casillas from '../components/movimientos/Casillas';
import CamposDestino from '../components/movimientos/CamposDestino';
import Cabecera from '../components/ui/Cabecera';
import Campo from '../components/ui/Campo';
import Panel from '../components/ui/Panel';
import { IconoCategoria } from '../components/ui/Categoria';
import { useConfirmar } from '../components/ui/ConfirmarContext';

const vacio = () => ({
    fecha: aFechaLocalInput(new Date()), periodo_id: null, semana_id: '',
    destino_tipo: 'ruta', ruta_nombre: '', nota_terceros: '', envio_id: nuevoEnvio(), cantidades: {}, // { idProducto: casillas }
});
// Los borradores de la versión anterior guardaban un solo número por producto
const casillasDeProducto = (datos, id) => {
    const valor = datos.cantidades[id] ?? {};
    return typeof valor === 'object' ? valor : { [claveSueltas]: valor };
};
const conCantidades = (datos) => Object.keys(datos.cantidades).some((id) => hayEscrito(casillasDeProducto(datos, id)));

function FilaProducto({ producto, stock, casillas, onCasillas }) {
    const empaques = producto.empaques ?? [];
    const { cantidad: total, empaques: contados } = sumarCasillas(empaques, casillas);
    const queda = redondear(stock - total);
    const escrito = hayEscrito(casillas);
    const falta = total > 0 && queda < -0.0001;
    // Con lo escrito o, si no hay nada, con el stock actual
    const final = total > 0 ? queda : stock;
    const faltante = final < 0 ? equivalencias(final, producto).join(' · ') : '';
    const detalle = total > 0 ? [desglose(total, contados, producto), medidaTotal(total, producto)].filter(Boolean).join(' · ') : '';

    // Intro pasa a la casilla siguiente en lugar de enviar el despacho a medias
    const alPulsar = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const todas = [...e.currentTarget.form.querySelectorAll('[data-cantidad]')];
        todas[todas.indexOf(e.currentTarget) + 1]?.focus();
    };

    return (
        <li className={`flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 ${escrito ? 'bg-marca-50' : ''}`}>
            <span className="hidden sm:block"><IconoCategoria id={producto.categoria} /></span>
            <div className="flex-1 min-w-36">
                <p className="text-sm font-medium wrap-break-word">{producto.nombre}</p>
                <p className={`text-sm tabular-nums ${falta ? 'font-medium text-amber-800' : 'text-stone-600'}`}>
                    Stock {producto.unidad ? contar(stock, producto.unidad) : formatearNumero(stock)}{total > 0 && ` · quedarán ${formatearNumero(queda)}`}
                    {falta && <AlertTriangle size={16} className="inline ml-1.5 -mt-0.5 text-amber-700" aria-label="Supera el stock" />}
                </p>
                {detalle && <p className="text-sm text-stone-600 tabular-nums">Salen <b className="font-semibold text-stone-900">{producto.unidad ? contar(total, producto.unidad) : formatearNumero(total)}</b> = {detalle}</p>}
                {faltante && <p className={`text-sm tabular-nums ${falta ? 'text-amber-800' : 'text-red-700'}`}>{faltante}</p>}
            </div>
            <div className={`grid gap-2 ${empaques.length ? 'grid-cols-2 w-full sm:w-auto sm:grid-cols-[repeat(2,7.5rem)]' : 'w-28 sm:w-30'}`}>
                <Casillas compacta producto={producto} empaques={empaques} valores={casillas} onKeyDown={alPulsar} onCambio={(clave, valor) => onCasillas({ ...casillas, [clave]: valor })} />
            </div>
        </li>
    );
}

/** Lo que se va a registrar, para repasarlo antes de guardar. */
function Repaso({ items, nombres, destino, periodo, avisos }) {
    return (
        <div className="space-y-3">
            <p>{plural(items.length, 'salida', 'salidas')} para «{destino}» en {periodo}.</p>
            <ul className="max-h-64 overflow-y-auto divide-y divide-stone-200 border-y border-stone-200 text-sm" tabIndex={0} aria-label="Productos del despacho">
                {items.map((i) => {
                    const p = nombres.get(i.producto_id);
                    return (
                        <li key={i.producto_id} className="flex justify-between gap-4 py-2">
                            <span className="min-w-0 wrap-break-word">{p.nombre}{desglose(i.cantidad, i.empaques, p) && <span className="block text-xs text-stone-600">{desglose(i.cantidad, i.empaques, p)}</span>}</span>
                            <b className="shrink-0 font-semibold text-stone-900 tabular-nums">{p.unidad ? contar(i.cantidad, p.unidad) : formatearNumero(i.cantidad)}</b>
                        </li>
                    );
                })}
            </ul>
            {avisos > 0 && <p className="text-amber-800">{plural(avisos, 'producto supera', 'productos superan')} el stock.</p>}
        </div>
    );
}

export default function Despacho() {
    const { usuario } = useAuth();
    const navegar = useNavigate();
    const confirmar = useConfirmar();
    const [datos, setDatos, recuperado, descartar] = useBorrador(`despacho_${usuario.id}`, vacio, conCantidades);
    const [buscar, setBuscar] = useState('');
    const cambiar = (cambios) => setDatos((previos) => ({ ...previos, ...cambios }));

    const consulta = useProductosTodos();
    const productos = elegibles(consulta.data ?? []);
    const { data: stock } = useDatos('/productos/stock', undefined, { staleTime: 0 });
    const { data: periodos = [] } = usePeriodos();
    const periodoReciente = usePeriodoReciente();
    const periodoId = datos.periodo_id ?? periodoReciente;
    const { data: semanas = [] } = useSemanas(periodoId);

    const escritos = productos.filter((p) => hayEscrito(casillasDeProducto(datos, p.id)));
    const items = escritos.map((p) => ({ producto_id: p.id, ...sumarCasillas(p.empaques ?? [], casillasDeProducto(datos, p.id)) }));
    const sinStock = stock ? items.filter((i) => i.cantidad - (stock[i.producto_id] ?? 0) > 0.0001).length : 0;
    const visibles = productos.filter((p) => p.nombre.toLowerCase().includes(buscar.trim().toLowerCase()));
    const destino = datos.destino_tipo === 'ruta' ? datos.ruta_nombre : datos.nota_terceros;

    const guardado = useAccion((cuerpo) => api.post('/movimientos/despacho', cuerpo), {
        exito: (cuerpo) => `Despacho registrado: ${plural(cuerpo.items.length, 'producto', 'productos')}`,
        error: 'No se pudo registrar el despacho',
        // Ya se avisó de que se guardó con otros datos: si se insiste, es un despacho distinto
        alFallar: (fallo) => fallo.response?.status === 409 && cambiar({ envio_id: nuevoEnvio() }),
        alTerminar: () => {
            descartar();
            navegar('/movimientos');
        },
    });

    const enviar = async (e) => {
        e.preventDefault();
        if (guardado.isPending) return;
        if (items.length === 0) return toast.error('Escribe la cantidad de al menos un producto');
        for (const p of escritos) {
            const problema = errorCasillas(p.empaques ?? [], casillasDeProducto(datos, p.id));
            if (!problema) continue;
            setBuscar(p.nombre);
            return toast.error(`${p.nombre}: ${problema.charAt(0).toLowerCase()}${problema.slice(1)}`);
        }
        const periodo = periodos.find((p) => p.id === Number(periodoId))?.nombre;
        const seguir = await confirmar({
            titulo: 'Registrar despacho', accion: 'Registrar', positiva: true,
            detalle: <Repaso items={items} nombres={new Map(productos.map((p) => [p.id, p]))} destino={destino} periodo={periodo} avisos={sinStock} />,
        });
        if (!seguir) return;
        guardado.mutate({
            envio_id: datos.envio_id,
            fecha: new Date(datos.fecha).toISOString(),
            periodo_id: Number(periodoId),
            semana_id: datos.semana_id ? Number(datos.semana_id) : null,
            destino_tipo: datos.destino_tipo,
            ruta_nombre: datos.destino_tipo === 'ruta' ? datos.ruta_nombre : null,
            nota_terceros: datos.destino_tipo === 'tercero' ? datos.nota_terceros : null,
            items,
        });
    };

    return (
        <div className="space-y-6">
            <div>
                <Link to="/movimientos" className="inline-flex items-center gap-1.5 mb-3 py-1 text-sm font-medium text-marca-700 hover:underline underline-offset-4">
                    <ArrowLeft size={16} aria-hidden="true" /> Movimientos
                </Link>
                <Cabecera titulo="Despacho" detalle="Registra de una vez la salida de varios productos al mismo destino." />
            </div>

            {recuperado && (
                <p role="status" className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 rounded-xl bg-marca-100 text-sm text-marca-900">
                    Recuperamos el despacho que dejaste sin terminar.
                    <button type="button" onClick={descartar} className="btn btn-claro min-h-9">Empezar de nuevo</button>
                </p>
            )}

            <form onSubmit={enviar} className="space-y-4">
                <div className="grid lg:grid-cols-[20rem_1fr] gap-6 items-start">
                <div className="tarjeta p-5 space-y-4 lg:sticky lg:top-8">
                    <CamposDestino datos={datos} cambiar={cambiar} />
                    <Campo etiqueta="Periodo">
                        <select name="periodo_id" required value={periodoId} onChange={(e) => cambiar({ periodo_id: e.target.value, semana_id: '' })} className="campo">
                            <option value="">Seleccionar…</option>
                            {elegibles(periodos).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                        </select>
                    </Campo>
                    {semanas.length > 0 && (
                        <Campo etiqueta="Semana de galería y aseo" opcional>
                            <select name="semana_id" value={datos.semana_id} onChange={(e) => cambiar({ semana_id: e.target.value })} className="campo">
                                <option value="">Seleccionar…</option>
                                {semanas.map((s) => <option key={s.id} value={s.id}>Semana {s.numero}</option>)}
                            </select>
                        </Campo>
                    )}
                    <Campo etiqueta="Fecha y hora">
                        <input type="datetime-local" name="fecha" required value={datos.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} className="campo" />
                    </Campo>
                </div>

                <div className="space-y-3">
                    <input type="search" aria-label="Buscar producto" placeholder="Buscar producto" value={buscar} onChange={(e) => setBuscar(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} className="campo" />
                    <Panel consulta={consulta} vacio={visibles.length === 0} titulo="Ningún producto coincide" detalle="Prueba con otro nombre.">
                        {Object.entries(CATEGORIAS).map(([id, { nombre }]) => {
                            const grupo = visibles.filter((p) => p.categoria === id);
                            return grupo.length > 0 && (
                                <section key={id} aria-label={nombre}>
                                    <h2 className="px-4 py-2 bg-stone-50 border-y border-stone-200 text-sm font-semibold text-stone-600">{nombre}</h2>
                                    <ul className="divide-y divide-stone-200">
                                        {grupo.map((p) => (
                                            <FilaProducto key={p.id} producto={p} stock={stock?.[p.id] ?? 0} casillas={casillasDeProducto(datos, p.id)}
                                                onCasillas={(casillas) => cambiar({ cantidades: { ...datos.cantidades, [p.id]: casillas } })} />
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}
                    </Panel>
                </div>
                </div>

                <div className="sticky z-20 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 flex items-center justify-between gap-3 p-3 pl-4 tarjeta shadow-lg">
                    <p aria-live="polite" className="min-w-0 text-sm">
                        <b className="block font-semibold">{items.length ? plural(items.length, 'producto', 'productos') : 'Sin productos'}</b>
                        <span className={sinStock ? 'text-amber-800' : 'text-stone-600'}>
                            {sinStock ? `${plural(sinStock, 'supera', 'superan')} el stock` : 'Deja vacío lo que no sale'}
                        </span>
                    </p>
                    <button type="submit" disabled={guardado.isPending} className="btn btn-primario shrink-0">
                        {guardado.isPending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />} Registrar despacho
                    </button>
                </div>
            </form>
        </div>
    );
}
