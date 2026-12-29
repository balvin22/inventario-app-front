import { useState } from 'react';
import { ClipboardCheck, Plus, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAccion, usePagina, usePeriodos, useProductosTodos } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { CONSTANCIA, SE_PUEDE_DESHACER } from '../lib/avisos';
import { formatearNumero, plural } from '../lib/formato';
import { puedeEditarMovimiento } from '../lib/roles';
import { redondear } from '../lib/unidades';
import { useFiltros } from '../lib/useFiltros';
import MovimientoForm from '../components/MovimientoForm';
import AjusteForm from '../components/movimientos/AjusteForm';
import MovimientosTable from '../components/movimientos/MovimientosTable';
import MovimientosToolbar from '../components/movimientos/MovimientosToolbar';
import Cabecera from '../components/ui/Cabecera';
import Paginacion from '../components/ui/Paginacion';
import Panel from '../components/ui/Panel';
import { useConfirmar } from '../components/ui/ConfirmarContext';

const TERCEROS = '__tercero__';

export default function Movimientos() {
    const { usuario, puedeGestionar, puedeRegistrar } = useAuth();
    const confirmar = useConfirmar();
    const { filtros, pagina, cambiar, irAPagina, limpiar, hayFiltros } = useFiltros(['tipo', 'buscar', 'periodo', 'semana', 'destino', 'estado']);
    const [enEdicion, setEnEdicion] = useState(null); // {} al crear, el movimiento al editar
    const [ajustando, setAjustando] = useState(false);

    const { data: productos = [] } = useProductosTodos();
    const { data: periodos = [] } = usePeriodos();
    const nombres = new Map(productos.map((p) => [p.id, p.nombre]));
    const nombreProducto = (id) => nombres.get(id) ?? (productos.length ? 'Producto desconocido' : '…');
    const nombrePeriodo = (id) => periodos.find((p) => p.id === id)?.nombre ?? '';

    const consulta = usePagina('/movimientos/', {
        page: pagina, limit: 25,
        search: filtros.buscar || undefined,
        tipo: filtros.tipo === 'ajuste' ? undefined : filtros.tipo || undefined,
        ajuste: filtros.tipo ? filtros.tipo === 'ajuste' : undefined,
        anulado: filtros.estado ? filtros.estado === 'anulado' : undefined,
        periodo_id: filtros.periodo || undefined,
        semana_id: filtros.semana || undefined,
        destino_tipo: filtros.destino === TERCEROS ? 'tercero' : undefined,
        ruta_nombre: filtros.destino && filtros.destino !== TERCEROS ? filtros.destino : undefined,
    });
    const movimientos = consulta.data?.data ?? [];

    const anulacion = useAccion(({ id, motivo }) => api.post(`/movimientos/${id}/anular`, { motivo }), { exito: 'Movimiento anulado', error: 'No se pudo anular el movimiento' });
    const restauracion = useAccion((m) => api.post(`/movimientos/${m.id}/restaurar`), { exito: 'Movimiento restaurado', error: 'No se pudo restaurar el movimiento' });
    const cambiarEstado = async (m) => {
        const restaurar = Boolean(m.anulado_en);
        const producto = nombreProducto(m.producto_id);
        // Se muestra cómo quedarían las existencias; si no se pueden consultar, se avisa igual
        const antes = await api.get(`/productos/${m.producto_id}/stock`).then((res) => res.data.stock_actual).catch(() => null);
        const despues = antes === null ? null : redondear(antes + ((m.tipo === 'entrada') === restaurar ? m.cantidad : -m.cantidad));
        const consecuencias = [
            antes === null ? `Cambiarán las existencias de «${producto}».`
                : `Las existencias de «${producto}» pasarán de ${formatearNumero(antes)} a ${formatearNumero(despues)}${despues < 0 ? ': quedarán en negativo' : ''}.`,
            'Cambiarán también los saldos del periodo, el Excel y el acta.',
            restaurar ? 'Volverá a contar como antes de anularlo.' : 'Seguirá en la lista, tachado y con el motivo.',
            ...(restaurar ? [] : [SE_PUEDE_DESHACER]),
            CONSTANCIA,
        ];
        const detalle = `Vas a ${restaurar ? 'restaurar' : 'anular'} ${m.ajuste ? 'el ajuste' : `la ${m.tipo}`} de ${formatearNumero(m.cantidad)} de «${producto}».`;
        if (restaurar) {
            if (await confirmar({ titulo: 'Restaurar movimiento', detalle, consecuencias, positiva: true, accion: 'Restaurar' })) restauracion.mutate(m);
            return;
        }
        const motivo = await confirmar({ titulo: 'Anular movimiento', detalle, consecuencias, pideMotivo: true, accion: 'Anular' });
        if (motivo) anulacion.mutate({ id: m.id, motivo });
    };

    return (
        <div className="space-y-6">
            <Cabecera titulo="Movimientos" detalle={consulta.data ? plural(consulta.data.total, 'registro', 'registros') + (hayFiltros ? ' con estos filtros' : ' en total') : 'Entradas y salidas de la bodega'}>
                {puedeRegistrar && <Link to="/movimientos/despacho" className="btn btn-claro"><Truck size={18} aria-hidden="true" /> Despacho</Link>}
                {puedeGestionar && <button type="button" onClick={() => setAjustando(true)} className="btn btn-claro"><ClipboardCheck size={18} aria-hidden="true" /> Ajustar por conteo</button>}
                {puedeRegistrar && <button type="button" onClick={() => setEnEdicion({})} className="btn btn-primario"><Plus size={18} aria-hidden="true" /> Registrar movimiento</button>}
            </Cabecera>

            <MovimientosToolbar filtros={filtros} cambiar={cambiar} limpiar={limpiar} hayFiltros={hayFiltros} periodos={periodos} terceros={TERCEROS} />

            <Panel consulta={consulta} vacio={movimientos.length === 0}
                titulo={hayFiltros ? 'Ningún movimiento coincide' : 'Todavía no hay movimientos'}
                detalle={hayFiltros ? 'Prueba con otros filtros.' : 'Registra la primera entrada o salida.'}
                accion={hayFiltros && <button type="button" onClick={limpiar} className="btn btn-claro">Quitar filtros</button>}
                pie={<Paginacion page={pagina} totalPages={consulta.data?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <MovimientosTable movimientos={movimientos} onEdit={setEnEdicion} puedeEditar={(m) => puedeEditarMovimiento(m, usuario)} onEstado={puedeGestionar ? cambiarEstado : undefined}
                    getProdName={nombreProducto} getProducto={(id) => productos.find((p) => p.id === id)} getPeriodoName={nombrePeriodo} />
            </Panel>

            {enEdicion && <MovimientoForm initialData={enEdicion.id ? enEdicion : null} onClose={() => setEnEdicion(null)} />}
            {ajustando && <AjusteForm onClose={() => setAjustando(false)} />}
        </div>
    );
}
