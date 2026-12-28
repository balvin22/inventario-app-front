import { useRef, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Loader2 } from 'lucide-react';
import api from '../api/axios';
import { useAccion, useDatos, usePeriodoReciente, usePeriodos, useProductosTodos, useSemanas } from '../api/consultas';
import { CATEGORIAS } from '../lib/categorias';
import { aFechaLocalInput, formatearNumero } from '../lib/formato';
import { claveEmpaque, contar, redondear } from '../lib/unidades';
import CampoCantidad from './movimientos/CampoCantidad';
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

    const [datos, setDatos] = useState(() => ({
        fecha: aFechaLocalInput(initialData?.fecha ?? new Date()),
        producto_id: initialData?.producto_id ?? '',
        tipo: initialData?.tipo ?? 'entrada',
        // Si se contó por empaques, se edita igual: 10 cajas de 24 y 5 sueltas
        cantidad: initialData?.empaque_cantidad ?? initialData?.cantidad ?? '',
        empaque: initialData?.empaque_nombre ? claveEmpaque({ nombre: initialData.empaque_nombre, unidades: initialData.empaque_unidades }) : '',
        sueltas: (initialData?.empaque_nombre && redondear(initialData.cantidad - initialData.empaque_cantidad * initialData.empaque_unidades)) || '',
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

    // El empaque con que se registró puede haberse quitado después del producto
    const empaques = [...(producto?.empaques ?? [])];
    if (initialData?.empaque_nombre && Number(datos.producto_id) === initialData.producto_id) {
        const usado = { nombre: initialData.empaque_nombre, unidades: initialData.empaque_unidades };
        if (!empaques.some((e) => claveEmpaque(e) === claveEmpaque(usado))) empaques.push(usado);
    }
    const empaque = empaques.find((e) => claveEmpaque(e) === datos.empaque);
    const total = empaque ? redondear(Number(datos.cantidad) * empaque.unidades + Number(datos.sueltas)) : Number(datos.cantidad);

    // Solo advierte en las salidas; no bloquea el registro
    const { data: stock } = useDatos(`/productos/${datos.producto_id}/stock`, { excluir_movimiento_id: initialData?.id },
        { enabled: esSalida && Boolean(datos.producto_id), staleTime: 0 });
    const disponible = esSalida && datos.producto_id ? stock?.stock_actual : undefined;
    const superaStock = disponible !== undefined && total > disponible;

    const guardado = useAccion(
        ({ cuerpo }) => (initialData ? api.patch(`/movimientos/${initialData.id}`, cuerpo) : api.post('/movimientos/', cuerpo)),
        {
            exito: initialData ? 'Movimiento actualizado' : 'Movimiento registrado',
            error: 'No se pudo guardar el movimiento',
            alTerminar: ({ otro }) => {
                if (!otro) return onClose();
                // Se conservan fecha, tipo, periodo y destino para registrar varios seguidos
                cambiar({ producto_id: '', cantidad: '', empaque: '', sueltas: '', periodo_id: periodoId });
                selectorProducto.current?.focus();
            },
        }
    );

    const enviar = (e) => {
        e.preventDefault();
        if (guardado.isPending) return;
        guardado.mutate({
            otro: e.nativeEvent.submitter?.name === 'otro',
            cuerpo: {
                // El campo no muestra los segundos: si la fecha no cambió, se conserva la original
                fecha: initialData && datos.fecha === aFechaLocalInput(initialData.fecha) ? initialData.fecha : new Date(datos.fecha).toISOString(),
                producto_id: Number(datos.producto_id),
                tipo: datos.tipo,
                cantidad: total,
                empaque_nombre: empaque?.nombre ?? null,
                empaque_unidades: empaque?.unidades ?? null,
                empaque_cantidad: empaque ? Number(datos.cantidad) : null,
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

                <div className={empaques.length ? 'space-y-4' : 'grid sm:grid-cols-[1fr_9rem] gap-4'}>
                    <Campo etiqueta="Producto">
                        <select ref={selectorProducto} name="producto_id" required value={datos.producto_id} onChange={(e) => cambiar({ producto_id: e.target.value, empaque: '', sueltas: '' })} className="campo" data-inicial>
                            <option value="">{cargandoProductos ? 'Cargando…' : 'Seleccionar…'}</option>
                            {Object.entries(CATEGORIAS).map(([id, c]) => (
                                <optgroup key={id} label={c.nombre}>
                                    {productos.filter((p) => p.categoria === id).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </Campo>
                    <CampoCantidad producto={producto} empaques={empaques} datos={datos} total={total} cambiar={cambiar} />
                </div>

                {disponible !== undefined && !superaStock && <p className="-mt-2 text-sm text-stone-600">Stock disponible: {producto?.unidad ? contar(disponible, producto.unidad) : formatearNumero(disponible)}</p>}
                {superaStock && (
                    <p role="status" className="flex items-start gap-2 -mt-2 px-3 py-2.5 rounded-lg bg-amber-100 text-sm text-amber-900">
                        <AlertTriangle size={18} className="shrink-0" aria-hidden="true" />
                        <span>La salida supera el stock disponible ({formatearNumero(disponible)}). Puedes registrarla de todos modos.</span>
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
                            {periodos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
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
