import { useState } from 'react';
import { Download, FileText, Loader2, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { usePagina, usePeriodos } from '../api/consultas';
import { aFechaLocalInput, descargarArchivo, mensajeError, plural } from '../lib/formato';
import { useFiltros } from '../lib/useFiltros';
import { CATEGORIAS } from '../lib/categorias';
import AvisoActividad from '../components/dashboard/AvisoActividad';
import ActaDashboardModal from '../components/dashboard/ActaDashboardModal';
import ResumenStock from '../components/dashboard/ResumenStock';
import TablaGlobal from '../components/dashboard/TablaGlobal';
import Buscador from '../components/ui/Buscador';
import { nombreConEstado } from '../lib/estados';
import Cabecera from '../components/ui/Cabecera';
import Paginacion from '../components/ui/Paginacion';
import Panel from '../components/ui/Panel';

export default function Dashboard() {
    const { filtros, pagina, cambiar, irAPagina, limpiar, hayFiltros } = useFiltros(['buscar', 'categoria', 'periodo', 'estado']);
    const [verActa, setVerActa] = useState(false);
    const { data: periodos = [] } = usePeriodos();

    const params = {
        search: filtros.buscar || undefined,
        categoria: filtros.categoria || undefined,
        periodo_id: filtros.periodo || undefined,
        estado: filtros.estado || undefined,
    };
    const consulta = usePagina('/reportes/dashboard/matrix/global', { ...params, page: pagina, limit: 25 });
    const { headers = [], data: filas = [], resumen, pagination } = consulta.data ?? {};
    const total = pagination?.total ?? 0;

    const excel = useMutation({
        mutationFn: () => api.get('/reportes/exportar-excel', { params, responseType: 'blob' }),
        onSuccess: (res) => {
            descargarArchivo(res.data, `Inventario_${aFechaLocalInput(new Date()).slice(0, 10)}.xlsx`);
            toast.success('Excel descargado');
        },
        onError: (error) => toast.error(mensajeError(error, 'No se pudo generar el Excel')),
    });

    return (
        <div className="space-y-6">
            <Cabecera titulo="Inventario global" detalle={consulta.data ? plural(total, 'producto', 'productos') + (hayFiltros ? ' con estos filtros' : ' en total') : 'Existencias por producto y periodo'}>
                <button type="button" onClick={() => setVerActa(true)} disabled={!total} className="btn btn-claro">
                    <FileText size={18} aria-hidden="true" /> Acta PDF
                </button>
                <button type="button" onClick={() => excel.mutate()} disabled={excel.isPending || !total} className="btn btn-primario">
                    {excel.isPending ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
                    {excel.isPending ? 'Generando…' : 'Exportar Excel'}
                </button>
            </Cabecera>

            <AvisoActividad />
            {resumen && <ResumenStock resumen={resumen} estado={filtros.estado} onEstado={(estado) => cambiar({ estado })} />}

            <div className="grid grid-cols-2 lg:flex gap-3 lg:[&>select]:w-56">
                <div className="col-span-2 lg:flex-1"><Buscador valor={filtros.buscar} onBuscar={(buscar) => cambiar({ buscar })} placeholder="Buscar producto" /></div>
                <select aria-label="Categoría" value={filtros.categoria} onChange={(e) => cambiar({ categoria: e.target.value })} className="campo">
                    <option value="">Categoría: todas</option>
                    {Object.entries(CATEGORIAS).map(([id, c]) => <option key={id} value={id}>{c.nombre}</option>)}
                </select>
                <select aria-label="Periodo" value={filtros.periodo} onChange={(e) => cambiar({ periodo: e.target.value, ...(filtros.estado === 'bajo' && { estado: '' }) })} className="campo">
                    <option value="">Periodo: todos</option>
                    {periodos.map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                </select>
                {hayFiltros && <button type="button" onClick={limpiar} className="btn btn-claro col-span-2 lg:col-span-1"><X size={16} aria-hidden="true" /> Limpiar</button>}
            </div>

            <Panel consulta={consulta} vacio={filas.length === 0}
                titulo={hayFiltros ? 'Ningún producto coincide' : 'Todavía no hay productos'}
                detalle={hayFiltros ? 'Prueba con otros filtros.' : 'Aparecerán aquí cuando se agreguen al catálogo.'}
                accion={hayFiltros && <button type="button" onClick={limpiar} className="btn btn-claro">Quitar filtros</button>}
                pie={<Paginacion page={pagina} totalPages={pagination?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <TablaGlobal periodos={headers} filas={filas} conMinimo={!filtros.periodo} />
            </Panel>

            {verActa && <ActaDashboardModal filtros={params} total={total} onClose={() => setVerActa(false)} />}
        </div>
    );
}
