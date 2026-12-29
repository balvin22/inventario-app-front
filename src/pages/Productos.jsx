import { useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/axios';
import { useAccion, useDatos, usePagina } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { CONSTANCIA, SE_PUEDE_DESHACER } from '../lib/avisos';
import { CATEGORIAS } from '../lib/categorias';
import { formatearNumero } from '../lib/formato';
import { useFiltros } from '../lib/useFiltros';
import ProductForm from '../components/productos/ProductForm';
import ProductTable from '../components/productos/ProductTable';
import Buscador from '../components/ui/Buscador';
import Cabecera from '../components/ui/Cabecera';
import Modal from '../components/ui/Modal';
import Paginacion from '../components/ui/Paginacion';
import Panel from '../components/ui/Panel';
import { useConfirmar } from '../components/ui/ConfirmarContext';

const PESTANAS = [['', 'all', 'Todos'], ...Object.entries(CATEGORIAS).map(([id, c]) => [id, id, c.nombre]), ['inactivos', 'inactivos', 'Inactivos']];

export default function Productos() {
    const { puedeGestionar } = useAuth();
    const confirmar = useConfirmar();
    const { filtros, pagina, cambiar, irAPagina, limpiar, hayFiltros } = useFiltros(['buscar', 'categoria']);
    const [enEdicion, setEnEdicion] = useState(null); // {} al crear, el producto al editar

    const verInactivos = filtros.categoria === 'inactivos';

    const consulta = usePagina('/productos/', {
        page: pagina, limit: 25, search: filtros.buscar || undefined, activo: !verInactivos,
        categoria: verInactivos ? undefined : filtros.categoria || undefined,
    });
    const { data: conteo } = useDatos('/productos/stats');
    const productos = consulta.data?.data ?? [];

    const cambio = useAccion((p) => api.post(`/productos/${p.id}/${p.activo ? 'desactivar' : 'reactivar'}`), {
        exito: (p) => (p.activo ? 'Producto desactivado' : 'Producto reactivado'), error: 'No se pudo cambiar el producto',
    });
    const cambiarEstado = async (p) => {
        if (!p.activo) return cambio.mutate(p);
        const quedan = await api.get(`/productos/${p.id}/stock`).then((res) => res.data.stock_actual).catch(() => 0);
        const consecuencias = [
            'No se podrá elegir en entradas, salidas ni despachos.',
            ...(Math.abs(quedan) > 0.0001 ? [`Tiene ${formatearNumero(quedan)} en existencias: seguirá en Stock, marcado como inactivo, hasta quedar en cero.`] : []),
            'Sus movimientos y reportes se conservan.', SE_PUEDE_DESHACER, CONSTANCIA,
        ];
        if (await confirmar({ titulo: 'Desactivar producto', detalle: `Vas a desactivar «${p.nombre}».`, consecuencias, accion: 'Desactivar' })) cambio.mutate(p);
    };
    const nuevo = puedeGestionar && <button type="button" onClick={() => setEnEdicion({})} className="btn btn-primario"><Plus size={18} aria-hidden="true" /> Nuevo producto</button>;

    return (
        <div className="space-y-6">
            <Cabecera titulo="Productos" detalle="Catálogo de lo que entra y sale de la bodega.">{nuevo}</Cabecera>

            <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
                <div role="group" aria-label="Categoría" className="flex gap-2 -mx-4 px-4 py-1 overflow-x-auto sm:mx-0 sm:px-1">
                    {PESTANAS.filter(([id]) => id !== 'inactivos' || verInactivos || conteo?.inactivos > 0).map(([id, clave, nombre]) => (
                        <button key={clave} type="button" aria-pressed={filtros.categoria === id} onClick={() => cambiar({ categoria: id })}
                            className="btn btn-claro shrink-0 rounded-full aria-pressed:bg-marca-700 aria-pressed:border-marca-700 aria-pressed:text-white enabled:aria-pressed:hover:bg-marca-800">
                            {nombre} {conteo && <span className="font-normal opacity-75 tabular-nums">{conteo[clave]}</span>}
                        </button>
                    ))}
                </div>
                <div className="lg:w-80"><Buscador valor={filtros.buscar} onBuscar={(buscar) => cambiar({ buscar })} placeholder="Buscar producto" /></div>
            </div>

            <Panel consulta={consulta} vacio={productos.length === 0}
                titulo={hayFiltros ? 'Ningún producto coincide' : 'El catálogo está vacío'}
                detalle={hayFiltros ? verInactivos ? 'No hay productos inactivos.' : 'Prueba con otra búsqueda o categoría.' : 'Agrega el primer producto para empezar.'}
                accion={hayFiltros ? <button type="button" onClick={limpiar} className="btn btn-claro">Quitar filtros</button> : nuevo}
                pie={<Paginacion page={pagina} totalPages={consulta.data?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <ProductTable productos={productos} onEdit={puedeGestionar ? setEnEdicion : undefined} onEstado={puedeGestionar ? cambiarEstado : undefined} />
            </Panel>

            {enEdicion && (
                <Modal titulo={enEdicion.id ? 'Editar producto' : 'Nuevo producto'} onClose={() => setEnEdicion(null)} ancho="sm:max-w-xl">
                    <ProductForm producto={enEdicion} onClose={() => setEnEdicion(null)} />
                </Modal>
            )}
        </div>
    );
}
