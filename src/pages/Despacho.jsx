import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAccion, useDatos, usePeriodoReciente, usePeriodos, useProductosTodos, useSemanas } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { CATEGORIAS } from '../lib/categorias';
import { aFechaLocalInput, formatearNumero, plural } from '../lib/formato';
import { claveEmpaque, contar, enPlural, redondear, textoEmpaque } from '../lib/unidades';
import { useBorrador } from '../lib/useBorrador';
import CamposDestino from '../components/movimientos/CamposDestino';
import Cabecera from '../components/ui/Cabecera';
import Campo from '../components/ui/Campo';
import Panel from '../components/ui/Panel';
import { IconoCategoria } from '../components/ui/Categoria';
import { useConfirmar } from '../components/ui/ConfirmarContext';

const vacio = () => ({
    fecha: aFechaLocalInput(new Date()), periodo_id: null, semana_id: '',
    destino_tipo: 'ruta', ruta_nombre: '', nota_terceros: '', cantidades: {}, empaques: {},
});
const conCantidades = (datos) => Object.values(datos.cantidades).some((c) => c !== '');

// Los borradores anteriores a los empaques no guardaban con cuál se contó
const empaqueDe = (datos, producto) => producto.empaques?.find((e) => claveEmpaque(e) === datos.empaques?.[producto.id]);

function FilaProducto({ producto, stock, cantidad, empaque, onCantidad, onEmpaque }) {
    const total = redondear((Number(cantidad) || 0) * (empaque?.unidades ?? 1));
    const queda = redondear(stock - total);
    const falta = cantidad !== '' && queda < -0.0001;

    // Intro pasa al producto siguiente en lugar de enviar el despacho a medias
    const alPulsar = (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const casillas = [...e.currentTarget.form.querySelectorAll('[data-cantidad]')];
        casillas[casillas.indexOf(e.currentTarget) + 1]?.focus();
    };

    return (
        <li className={`flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 px-4 py-2 ${cantidad !== '' ? 'bg-marca-50' : ''}`}>
            <span className="hidden sm:block"><IconoCategoria id={producto.categoria} /></span>
            <label htmlFor={`cantidad-${producto.id}`} className="flex-1 min-w-40">
                <span className="block text-sm font-medium wrap-break-word">{producto.nombre}</span>
                <span className={`text-sm tabular-nums ${falta ? 'font-medium text-amber-800' : 'text-stone-600'}`}>
                    Stock {producto.unidad ? contar(stock, producto.unidad) : formatearNumero(stock)}{empaque && total > 0 && ` · salen ${formatearNumero(total)}`}{cantidad !== '' && ` · quedarán ${formatearNumero(queda)}`}
                </span>
            </label>
            {falta && <AlertTriangle size={18} className="shrink-0 text-amber-700" aria-label="Supera el stock" />}
            <input id={`cantidad-${producto.id}`} data-cantidad type="number" inputMode="decimal" step={empaque ? 1 : 0.01} min={empaque ? 1 : 0.01} placeholder="0"
                value={cantidad} onChange={(e) => onCantidad(e.target.value)} onKeyDown={alPulsar} onWheel={(e) => e.currentTarget.blur()}
                className="campo w-28 shrink-0 text-right tabular-nums" />
            {producto.empaques?.length > 0 && (
                <select aria-label={`${producto.nombre}: contar en`} value={empaque ? claveEmpaque(empaque) : ''} onChange={(e) => onEmpaque(e.target.value)} className="campo flex-1 sm:flex-none sm:w-40 shrink-0">
                    <option value="">{enPlural(producto.unidad || 'unidad')}</option>
                    {producto.empaques.map((e) => <option key={claveEmpaque(e)} value={claveEmpaque(e)}>{textoEmpaque(e)}</option>)}
                </select>
            )}
        </li>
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
    const productos = consulta.data ?? [];
    const { data: stock } = useDatos('/productos/stock', undefined, { staleTime: 0 });
    const { data: periodos = [] } = usePeriodos();
    const periodoReciente = usePeriodoReciente();
    const periodoId = datos.periodo_id ?? periodoReciente;
    const { data: semanas = [] } = useSemanas(periodoId);

    const items = productos
        .filter((p) => (datos.cantidades[p.id] ?? '') !== '')
        .map((p) => {
            const escrita = Number(datos.cantidades[p.id]);
            const empaque = empaqueDe(datos, p);
            if (!empaque) return { producto_id: p.id, cantidad: escrita };
            return { producto_id: p.id, cantidad: redondear(escrita * empaque.unidades), empaque_nombre: empaque.nombre, empaque_unidades: empaque.unidades, empaque_cantidad: escrita };
        });
    const sinStock = stock ? items.filter((i) => i.cantidad - (stock[i.producto_id] ?? 0) > 0.0001).length : 0;
    const visibles = productos.filter((p) => p.nombre.toLowerCase().includes(buscar.trim().toLowerCase()));
    const destino = datos.destino_tipo === 'ruta' ? datos.ruta_nombre : datos.nota_terceros;

    const guardado = useAccion((cuerpo) => api.post('/movimientos/despacho', cuerpo), {
        exito: (cuerpo) => `Despacho registrado: ${plural(cuerpo.items.length, 'producto', 'productos')}`,
        error: 'No se pudo registrar el despacho',
        alTerminar: () => {
            descartar();
            navegar('/movimientos');
        },
    });

    const enviar = async (e) => {
        e.preventDefault();
        if (guardado.isPending) return;
        if (items.length === 0) return toast.error('Escribe la cantidad de al menos un producto');
        if (items.some((i) => !(i.cantidad > 0))) {
            setBuscar('');
            return toast.error('Las cantidades deben ser mayores que cero');
        }
        const periodo = periodos.find((p) => p.id === Number(periodoId))?.nombre;
        const aviso = sinStock ? ` ${plural(sinStock, 'producto supera', 'productos superan')} el stock.` : '';
        const seguir = await confirmar({
            titulo: 'Registrar despacho', accion: 'Registrar', positiva: true,
            detalle: `${plural(items.length, 'salida', 'salidas')} para «${destino}» en ${periodo}.${aviso}`,
        });
        if (!seguir) return;
        guardado.mutate({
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
                            {periodos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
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
                                            <FilaProducto key={p.id} producto={p} stock={stock?.[p.id] ?? 0} cantidad={datos.cantidades[p.id] ?? ''} empaque={empaqueDe(datos, p)}
                                                onEmpaque={(clave) => cambiar({ empaques: { ...datos.empaques, [p.id]: clave } })}
                                                onCantidad={(c) => cambiar({ cantidades: { ...datos.cantidades, [p.id]: c } })} />
                                        ))}
                                    </ul>
                                </section>
                            );
                        })}
                    </Panel>
                </div>
                </div>

                <div className="sticky z-20 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 flex flex-wrap items-center justify-between gap-3 p-3 pl-4 tarjeta shadow-lg">
                    <p aria-live="polite" className="text-sm">
                        <b className="block font-semibold">{items.length ? plural(items.length, 'producto', 'productos') : 'Sin productos'}</b>
                        <span className={sinStock ? 'text-amber-800' : 'text-stone-600'}>
                            {sinStock ? `${plural(sinStock, 'supera', 'superan')} el stock` : 'Deja vacío lo que no sale'}
                        </span>
                    </p>
                    <button type="submit" disabled={guardado.isPending} className="btn btn-primario">
                        {guardado.isPending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />} Registrar despacho
                    </button>
                </div>
            </form>
        </div>
    );
}
