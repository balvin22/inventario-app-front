import { useState } from 'react';
import { ClipboardCheck, Plus, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAccion, usePagina, usePeriodos, useProductosTodos } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { formatearNumero, plural } from '../lib/formato';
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
    const { esAdmin } = useAuth();
    const confirmar = useConfirmar();
    const { filtros, pagina, cambiar, irAPagina, limpiar, hayFiltros } = useFiltros(['tipo', 'buscar', 'periodo', 'semana', 'destino']);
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
        periodo_id: filtros.periodo || undefined,
        semana_id: filtros.semana || undefined,
        destino_tipo: filtros.destino === TERCEROS ? 'tercero' : undefined,
        ruta_nombre: filtros.destino && filtros.destino !== TERCEROS ? filtros.destino : undefined,
    });
    const movimientos = consulta.data?.data ?? [];

    const borrado = useAccion((m) => api.delete(`/movimientos/${m.id}`), { exito: 'Movimiento eliminado', error: 'No se pudo eliminar el movimiento' });
    const eliminar = async (m) => {
        const detalle = `Se eliminará ${m.ajuste ? 'el ajuste' : `la ${m.tipo}`} de ${formatearNumero(m.cantidad)} de «${nombreProducto(m.producto_id)}» y cambiarán las existencias. Quedará constancia en el historial.`;
        if (await confirmar({ titulo: 'Eliminar movimiento', detalle, accion: 'Eliminar' })) borrado.mutate(m);
    };

    return (
        <div className="space-y-6">
            <Cabecera titulo="Movimientos" detalle={consulta.data ? plural(consulta.data.total, 'registro', 'registros') + (hayFiltros ? ' con estos filtros' : ' en total') : 'Entradas y salidas de la bodega'}>
                <Link to="/movimientos/despacho" className="btn btn-claro"><Truck size={18} aria-hidden="true" /> Despacho</Link>
                {esAdmin && <button type="button" onClick={() => setAjustando(true)} className="btn btn-claro"><ClipboardCheck size={18} aria-hidden="true" /> Ajustar por conteo</button>}
                <button type="button" onClick={() => setEnEdicion({})} className="btn btn-primario"><Plus size={18} aria-hidden="true" /> Registrar movimiento</button>
            </Cabecera>

            <MovimientosToolbar filtros={filtros} cambiar={cambiar} limpiar={limpiar} hayFiltros={hayFiltros} periodos={periodos} terceros={TERCEROS} />

            <Panel consulta={consulta} vacio={movimientos.length === 0}
                titulo={hayFiltros ? 'Ningún movimiento coincide' : 'Todavía no hay movimientos'}
                detalle={hayFiltros ? 'Prueba con otros filtros.' : 'Registra la primera entrada o salida.'}
                accion={hayFiltros && <button type="button" onClick={limpiar} className="btn btn-claro">Quitar filtros</button>}
                pie={<Paginacion page={pagina} totalPages={consulta.data?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <MovimientosTable movimientos={movimientos} onEdit={setEnEdicion} onDelete={esAdmin ? eliminar : undefined}
                    getProdName={nombreProducto} getProducto={(id) => productos.find((p) => p.id === id)} getPeriodoName={nombrePeriodo} />
            </Panel>

            {enEdicion && <MovimientoForm initialData={enEdicion.id ? enEdicion : null} onClose={() => setEnEdicion(null)} />}
            {ajustando && <AjusteForm onClose={() => setAjustando(false)} />}
        </div>
    );
}
