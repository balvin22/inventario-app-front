import { useRef, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAccion, useDatos, usePeriodoReciente, usePeriodos, useProductosTodos, useSemanas } from '../api/consultas';
import { CATEGORIAS } from '../lib/categorias';
import { elegibles, nombreConEstado } from '../lib/estados';
import { aFechaLocalInput, formatearFecha, formatearNumero, plural, nuevoEnvio } from '../lib/formato';
import { casillasDe, claveEmpaque, contar, desglose, equivalencias, errorCasillas, enPlural, medidaTotal, sumarCasillas } from '../lib/unidades';
import Casillas from './movimientos/Casillas';
import CamposDestino from './movimientos/CamposDestino';
import Campo from './ui/Campo';
import Modal from './ui/Modal';
import Segmentos from './ui/Segmentos';

const TIPOS = [{ valor: 'entrada', texto: 'Entrada', icono: ArrowDownLeft }, { valor: 'salida', texto: 'Salida', icono: ArrowUpRight }];

export default function MovimientoForm({ onClose, initialData }) {
    const { data: productos = [], isPending: cargandoProductos } = useProductosTodos();
    const { data: periodos = [] } = usePeriodos();
    const periodoReciente = usePeriodoReciente();
    const selectorProducto = useRef(null);

    const [envio, setEnvio] = useState(nuevoEnvio);
    const [datos, setDatos] = useState(() => ({
        fecha: aFechaLocalInput(initialData?.fecha ?? new Date()),
        producto_id: initialData?.producto_id ?? '',
        tipo: initialData?.tipo ?? 'entrada',
        casillas: initialData ? casillasDe(initialData) : {}, // Una por empaque y otra de sueltas
        periodo_id: initialData?.periodo_id ?? null, // null: todavía no se ha elegido
        semana_id: initialData?.semana_id ?? '',
        destino_tipo: initialData?.destino_tipo ?? 'ruta',
        ruta_nombre: initialData?.ruta_nombre ?? '',
        nota_terceros: initialData?.nota_terceros ?? '',
    }));
    const cambiar = (cambios) => setDatos((previos) => ({ ...previos, ...cambios }));
    const alCambiar = (e) => cambiar({ [e.target.name]: e.target.value });

    const esSalida = datos.tipo === 'salida';
    const aRuta = datos.destino_tipo === 'ruta';
    // Se propone el último periodo usado hasta que se elija otro. No se deduce de la fecha:
    // los movimientos suelen registrarse antes de que empiece su periodo
    const periodoId = datos.periodo_id ?? periodoReciente;

    // Galería y aseo se controlan por semana. En aseo solo es obligatoria si el periodo tiene semanas creadas
    const producto = productos.find((p) => p.id === Number(datos.producto_id));
    const categoria = producto?.categoria;
    const usaSemana = categoria === 'galeria' || categoria === 'aseo';
    const { data: semanas = [], isPending: cargandoSemanas } = useSemanas(periodoId);
    const semanaObligatoria = !esSalida && (categoria === 'galeria' || semanas.length > 0);
    const semanaVacia = periodoId && !cargandoSemanas && semanas.length === 0 ? 'Sin semanas creadas' : 'Seleccionar…';

    // Los empaques con que se registró pueden haberse quitado después del producto
    const empaques = [...(producto?.empaques ?? [])];
    if (Number(datos.producto_id) === initialData?.producto_id) {
        (initialData.empaques ?? []).forEach((e) => {
            if (!empaques.some((otro) => claveEmpaque(otro) === claveEmpaque(e))) empaques.push(e);
        });
    }
    const conteo = sumarCasillas(empaques, datos.casillas);
    const total = conteo.cantidad;
    const comoCantidad = (n) => (producto?.unidad ? contar(n, producto.unidad) : formatearNumero(n));

    // Solo advierte en las salidas; no bloquea el registro
    const { data: stock } = useDatos(`/productos/${datos.producto_id}/stock`, { excluir_movimiento_id: initialData?.id },
        { enabled: Boolean(datos.producto_id), staleTime: 0 });
    const disponible = datos.producto_id ? stock?.stock_actual : undefined;
    const queda = disponible + (esSalida ? -total : total);
    const final = total > 0 ? queda : disponible;
    const faltante = final < 0 ? equivalencias(final, producto ?? {}).join(' · ') : '';
    const superaStock = esSalida && total > 0 && total > disponible;

    // El grano suele entrar una vez por periodo: si ya hay entradas, se avisa por si es la misma
    const { data: previas } = useDatos('/movimientos/', { producto_id: datos.producto_id, periodo_id: periodoId, tipo: 'entrada', ajuste: false, anulado: false, limit: 1 },
        { enabled: Boolean(!initialData && !esSalida && categoria === 'grano' && periodoId), staleTime: 0 });
    const ultima = previas?.data[0];

    const guardado = useAccion(
        ({ cuerpo }) => (initialData ? api.patch(`/movimientos/${initialData.id}`, cuerpo) : api.post('/movimientos/', cuerpo)),
        {
            exito: initialData ? 'Movimiento actualizado' : 'Movimiento registrado',
            error: 'No se pudo guardar el movimiento',
            // Ya se avisó de que se guardó con otros datos: si se insiste, es un registro distinto
            alFallar: (fallo) => fallo.response?.status === 409 && setEnvio(nuevoEnvio()),
            alTerminar: ({ otro }) => {
                if (!otro) return onClose();
                // Se conservan fecha, tipo, periodo y destino para registrar varios seguidos
                setEnvio(nuevoEnvio());
                cambiar({ producto_id: '', casillas: {}, periodo_id: periodoId });
                selectorProducto.current?.focus();
            },
        }
    );

    const enviar = (e) => {
        e.preventDefault();
        if (guardado.isPending) return;
        const problema = errorCasillas(empaques, datos.casillas);
        if (problema) return toast.error(problema);
        guardado.mutate({
            otro: e.nativeEvent.submitter?.name === 'otro',
            cuerpo: {
                ...(!initialData && { envio_id: envio }),
                // El campo no muestra los segundos: si la fecha no cambió, se conserva la original
                fecha: initialData && datos.fecha === aFechaLocalInput(initialData.fecha) ? initialData.fecha : new Date(datos.fecha).toISOString(),
                producto_id: Number(datos.producto_id),
                tipo: datos.tipo,
                ...conteo,
                periodo_id: Number(periodoId),
                semana_id: usaSemana && datos.semana_id ? Number(datos.semana_id) : null,
                destino_tipo: esSalida ? datos.destino_tipo : null,
                ruta_nombre: esSalida && aRuta ? datos.ruta_nombre : null,
                nota_terceros: esSalida && !aRuta ? datos.nota_terceros : null,
            },
        });
    };

    return (
        <Modal titulo={initialData ? 'Editar movimiento' : 'Registrar movimiento'} onClose={onClose} ancho="sm:max-w-lg">
            <form onSubmit={enviar} className="space-y-5">
                <Segmentos etiqueta="Tipo" nombre="tipo" valor={datos.tipo} onChange={(tipo) => cambiar({ tipo })} opciones={TIPOS} />

                <div className={`grid gap-4 ${empaques.length ? '' : 'sm:grid-cols-[1fr_10rem]'}`}>
                    <Campo etiqueta="Producto">
                        <select ref={selectorProducto} name="producto_id" required value={datos.producto_id} onChange={(e) => cambiar({ producto_id: e.target.value, casillas: {} })} className="campo" data-inicial>
                            <option value="">{cargandoProductos ? 'Cargando…' : 'Seleccionar…'}</option>
                            {Object.entries(CATEGORIAS).map(([id, c]) => (
                                <optgroup key={id} label={c.nombre}>
                                    {elegibles(productos, initialData?.producto_id).filter((p) => p.categoria === id).map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </Campo>
                    <div>
                    <div className={empaques.length ? 'grid grid-cols-2 sm:grid-cols-3 gap-4 items-end' : ''}>
                        <Casillas producto={producto} empaques={empaques} valores={datos.casillas} obligatoria
                            onCambio={(clave, valor) => cambiar({ casillas: { ...datos.casillas, [clave]: valor } })} />
                    </div>
                    {empaques.length > 0 && <p className="mt-1.5 text-sm text-stone-600">Escribe empaques, {enPlural(producto?.unidad || 'unidad')} o ambos: se suman.</p>}
                    </div>
                </div>

                {(total > 0 || disponible !== undefined) && producto && (
                    <dl aria-live="polite" className="-mt-1 px-3 py-2.5 rounded-lg bg-stone-100 text-sm space-y-1">
                        {total > 0 && (conteo.empaques || producto.empaques || producto.contenido) && (
                            <div className="flex flex-wrap justify-between gap-x-4">
                                <dt className="text-stone-600">{desglose(total, conteo.empaques, producto) || 'Total'}</dt>
                                <dd><b className="font-semibold">{comoCantidad(total)}</b>{producto.contenido && ` (${medidaTotal(total, producto)})`}</dd>
                            </div>
                        )}
                        {disponible !== undefined && (
                            <div className="flex flex-wrap justify-between gap-x-4">
                                <dt className="text-stone-600">Stock disponible: {formatearNumero(disponible)}</dt>
                                {total > 0 && <dd>Quedarán {formatearNumero(queda)}</dd>}
                            </div>
                        )}
                        {faltante && <div className="text-red-700"><dt className="sr-only">Para llegar a cero</dt><dd>{faltante}</dd></div>}
                    </dl>
                )}
                {superaStock && (
                    <p role="status" className="flex items-start gap-2 -mt-2 px-3 py-2.5 rounded-lg bg-amber-100 text-sm text-amber-900">
                        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
                        <span>La salida supera el stock disponible ({formatearNumero(disponible)}). Puedes registrarla de todos modos.</span>
                    </p>
                )}

                {previas?.total > 0 && (
                    <p role="status" className="flex items-start gap-2 -mt-2 px-3 py-2.5 rounded-lg bg-amber-100 text-sm text-amber-900">
                        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
                        <span>Ya hay {plural(previas.total, 'entrada', 'entradas')} de este producto en el periodo; la última, de {formatearNumero(ultima.cantidad)} el {formatearFecha(ultima.fecha)}. Si es otra distinta, regístrala.</span>
                    </p>
                )}

                {esSalida && <CamposDestino datos={datos} cambiar={cambiar} />}

                <div className="grid sm:grid-cols-2 gap-4">
                    <Campo etiqueta="Fecha y hora" className={usaSemana ? 'sm:col-span-2' : ''}>
                        <input type="datetime-local" name="fecha" required value={datos.fecha} onChange={alCambiar} className="campo" />
                    </Campo>
                    <Campo etiqueta="Periodo">
                        {/* La semana elegida pertenece al periodo anterior */}
                        <select name="periodo_id" required value={periodoId} onChange={(e) => cambiar({ periodo_id: e.target.value, semana_id: '' })} className="campo">
                            <option value="">Seleccionar…</option>
                            {elegibles(periodos, initialData?.periodo_id).map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                        </select>
                    </Campo>
                    {usaSemana && (
                        <Campo etiqueta="Semana" opcional={!semanaObligatoria}>
                            <select name="semana_id" required={semanaObligatoria} value={datos.semana_id} onChange={alCambiar} className="campo">
                                <option value="">{semanaVacia}</option>
                                {semanas.map((s) => <option key={s.id} value={s.id}>Semana {s.numero}</option>)}
                            </select>
                        </Campo>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row-reverse gap-3 pt-1">
                    <button type="submit" disabled={guardado.isPending} className="btn btn-primario flex-1">
                        {guardado.isPending && <Loader2 size={18} className="animate-spin" aria-hidden="true" />} {initialData ? 'Guardar cambios' : 'Registrar'}
                    </button>
                    {!initialData && <button type="submit" name="otro" disabled={guardado.isPending} className="btn btn-claro flex-1">Registrar y añadir otro</button>}
                </div>
            </form>
        </Modal>
    );
}
