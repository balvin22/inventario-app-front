import { useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../api/axios';
import { useAccion, useDatos, usePagina } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import { CONSTANCIA } from '../lib/avisos';
import { CATEGORIAS } from '../lib/categorias';
import { useFiltros } from '../lib/useFiltros';
import ProductForm from '../components/productos/ProductForm';
import ProductTable from '../components/productos/ProductTable';
import Buscador from '../components/ui/Buscador';
import Cabecera from '../components/ui/Cabecera';
import Modal from '../components/ui/Modal';
import Paginacion from '../components/ui/Paginacion';
import Panel from '../components/ui/Panel';
import { useConfirmar } from '../components/ui/ConfirmarContext';

const PESTANAS = [['', 'all', 'Todos'], ...Object.entries(CATEGORIAS).map(([id, c]) => [id, id, c.nombre])];

export default function Productos() {
    const { puedeGestionar } = useAuth();
    const confirmar = useConfirmar();
    const { filtros, pagina, cambiar, irAPagina, limpiar, hayFiltros } = useFiltros(['buscar', 'categoria']);
    const [enEdicion, setEnEdicion] = useState(null); // {} al crear, el producto al editar

    const consulta = usePagina('/productos/', {
        page: pagina, limit: 25, search: filtros.buscar || undefined, categoria: filtros.categoria || undefined,
    });
    const { data: conteo } = useDatos('/productos/stats');
    const productos = consulta.data?.data ?? [];

    const borrado = useAccion((p) => api.delete(`/productos/${p.id}`), { exito: 'Producto eliminado', error: 'No se pudo eliminar el producto' });
    const eliminar = async (p) => {
        if (await confirmar({ titulo: 'Eliminar producto', detalle: `Vas a eliminar «${p.nombre}» del catálogo.`, irreversible: true,
            consecuencias: ['No se podrá volver a elegir en entradas, salidas ni despachos.', 'No se puede deshacer: habría que crearlo otra vez, con sus empaques.', 'Si tiene movimientos, el sistema no dejará eliminarlo.', CONSTANCIA], accion: 'Eliminar' })) borrado.mutate(p);
    };
    const nuevo = puedeGestionar && <button type="button" onClick={() => setEnEdicion({})} className="btn btn-primario"><Plus size={18} aria-hidden="true" /> Nuevo producto</button>;

    return (
        <div className="space-y-6">
            <Cabecera titulo="Productos" detalle="Catálogo de lo que entra y sale de la bodega.">{nuevo}</Cabecera>

            <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
                <div role="group" aria-label="Categoría" className="flex gap-2 -mx-4 px-4 py-1 overflow-x-auto sm:mx-0 sm:px-1">
                    {PESTANAS.map(([id, clave, nombre]) => (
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
                detalle={hayFiltros ? 'Prueba con otra búsqueda o categoría.' : 'Agrega el primer producto para empezar.'}
                accion={hayFiltros ? <button type="button" onClick={limpiar} className="btn btn-claro">Quitar filtros</button> : nuevo}
                pie={<Paginacion page={pagina} totalPages={consulta.data?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <ProductTable productos={productos} onEdit={puedeGestionar ? setEnEdicion : undefined} onDelete={puedeGestionar ? eliminar : undefined} />
            </Panel>

            {enEdicion && (
                <Modal titulo={enEdicion.id ? 'Editar producto' : 'Nuevo producto'} onClose={() => setEnEdicion(null)} ancho="sm:max-w-xl">
                    <ProductForm producto={enEdicion} onClose={() => setEnEdicion(null)} />
                </Modal>
            )}
        </div>
    );
}
