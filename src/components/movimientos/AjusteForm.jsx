import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAccion, useDatos, usePeriodoReciente, usePeriodos, useProductosTodos } from '../../api/consultas';
import { MOTIVOS_AJUSTE } from '../../lib/ajustes';
import { CATEGORIAS } from '../../lib/categorias';
import { elegibles, nombreConEstado } from '../../lib/estados';
import { formatearNumero, nuevoEnvio } from '../../lib/formato';
import { desglose, errorCasillas, hayEscrito, redondear, sumarCasillas } from '../../lib/unidades';
import BotonGuardar from '../ui/BotonGuardar';
import Campo from '../ui/Campo';
import Modal from '../ui/Modal';
import Casillas from './Casillas';

/** Se escribe lo que hay en bodega; la diferencia con el sistema se registra como un movimiento aparte. */
export default function AjusteForm({ onClose }) {
    const { data: productos = [] } = useProductosTodos();
    const { data: periodos = [] } = usePeriodos();
    const periodoReciente = usePeriodoReciente();
    const cliente = useQueryClient();

    const [envio, setEnvio] = useState(nuevoEnvio);
    const [productoId, setProductoId] = useState('');
    const [casillas, setCasillas] = useState({});
    const [motivo, setMotivo] = useState('conteo');
    const [periodoElegido, setPeriodo] = useState(null);
    const periodoId = periodoElegido ?? periodoReciente;

    const producto = productos.find((p) => p.id === Number(productoId));
    const empaques = producto?.empaques ?? [];
    const { data: stock } = useDatos(`/productos/${productoId}/stock`, undefined, { enabled: Boolean(productoId), staleTime: 0 });
    const enSistema = stock?.stock_actual;

    const contado = sumarCasillas(empaques, casillas).cantidad;
    const listo = enSistema !== undefined && hayEscrito(casillas);
    const diferencia = listo ? redondear(contado - enSistema) : 0;
    const falta = diferencia < 0;
    const enPartes = producto && desglose(Math.abs(diferencia), null, producto);

    const guardado = useAccion((cuerpo) => api.post('/movimientos/ajuste', cuerpo), {
        exito: 'Existencias ajustadas',
        error: 'No se pudo guardar el ajuste',
        alTerminar: onClose,
        alFallar: (fallo) => {
            if (fallo.response?.status !== 409) return;
            // Otra persona registró algo mientras se contaba: se muestra la diferencia actual
            setEnvio(nuevoEnvio());
            cliente.invalidateQueries();
        },
    });

    const enviar = (e) => {
        e.preventDefault();
        if (guardado.isPending) return;
        const problema = errorCasillas(empaques, casillas, true);
        if (problema) return toast.error(hayEscrito(casillas) ? problema : 'Escribe cuánto hay en bodega. Si no queda nada, escribe 0');
        if (!listo) return toast.error('Espera a que carguen las existencias');
        if (!diferencia) return toast.error('Lo contado coincide con el sistema: no hay nada que ajustar');
        guardado.mutate({
            envio_id: envio, producto_id: Number(productoId), periodo_id: Number(periodoId),
            contado, esperado: enSistema, motivo: falta ? motivo : 'conteo',
        });
    };

    return (
        <Modal titulo="Ajustar por conteo" onClose={onClose} ancho="sm:max-w-lg">
            <form onSubmit={enviar} className="space-y-5">
                <p className="text-sm text-stone-600">Escribe lo que hay en bodega. Se registra la diferencia y no cambia ningún movimiento anterior.</p>
                <Campo etiqueta="Producto">
                    <select required value={productoId} onChange={(e) => { setProductoId(e.target.value); setCasillas({}); }} className="campo" data-inicial>
                        <option value="">Seleccionar…</option>
                        {Object.entries(CATEGORIAS).map(([id, c]) => (
                            <optgroup key={id} label={c.nombre}>
                                {productos.filter((p) => p.categoria === id).map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                            </optgroup>
                        ))}
                    </select>
                </Campo>

                {producto && (
                    <fieldset>
                        <legend className="mb-2 font-semibold">Contado en bodega</legend>
                        <div className={empaques.length ? 'grid grid-cols-2 sm:grid-cols-3 gap-4 items-end' : ''}>
                            <Casillas producto={producto} empaques={empaques} valores={casillas} obligatoria admiteCero
                                onCambio={(clave, valor) => setCasillas({ ...casillas, [clave]: valor })} />
                        </div>
                    </fieldset>
                )}

                {producto && enSistema !== undefined && (
                    <dl aria-live="polite" className="px-3 py-2.5 rounded-lg bg-stone-100 text-sm space-y-1">
                        <div className="flex justify-between gap-4"><dt className="text-stone-600">En el sistema</dt><dd>{formatearNumero(enSistema)}</dd></div>
                        {listo && (
                            <>
                                <div className="flex justify-between gap-4"><dt className="text-stone-600">Contado</dt><dd>{formatearNumero(contado)}</dd></div>
                                <div className={`flex flex-wrap justify-between gap-x-4 font-semibold ${falta ? 'text-red-700' : ''}`}>
                                    <dt>{diferencia === 0 ? 'Coincide' : falta ? 'Falta en bodega' : 'Sobra en bodega'}</dt>
                                    <dd className="text-right">{formatearNumero(Math.abs(diferencia))}{enPartes && <span className="block font-normal">{enPartes}</span>}</dd>
                                </div>
                            </>
                        )}
                    </dl>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                    {falta && (
                        <Campo etiqueta="Motivo">
                            <select value={motivo} onChange={(e) => setMotivo(e.target.value)} className="campo">
                                {Object.entries(MOTIVOS_AJUSTE).map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}
                            </select>
                        </Campo>
                    )}
                    <Campo etiqueta="Periodo" className={falta ? '' : 'sm:col-span-2'}>
                        <select required value={periodoId} onChange={(e) => setPeriodo(e.target.value)} className="campo">
                            <option value="">Seleccionar…</option>
                            {elegibles(periodos).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                        </select>
                    </Campo>
                </div>
                <BotonGuardar guardando={guardado.isPending}>Guardar ajuste</BotonGuardar>
            </form>
        </Modal>
    );
}
