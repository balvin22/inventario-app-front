import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { usePagina, usePeriodos } from '../api/consultas';
import { formatearFecha } from '../lib/formato';
import { useFiltros } from '../lib/useFiltros';
import ResumenRutas from '../components/dashboard/ResumenRutas';
import TablaSemanas from '../components/dashboard/TablaSemanas';
import Cabecera from '../components/ui/Cabecera';
import Paginacion from '../components/ui/Paginacion';
import { nombreConEstado } from '../lib/estados';
import Panel from '../components/ui/Panel';

export default function Periodo() {
    const { id } = useParams();
    const navegar = useNavigate();
    const { pagina, irAPagina } = useFiltros([]);
    const { data: periodos = [] } = usePeriodos();
    const consulta = usePagina(`/reportes/dashboard/matrix/${id}`, { page: pagina, limit: 25 });
    const { semanas_header: semanas = [], data: filas = [], rutas_completas, terceros_completos, pagination } = consulta.data ?? {};
    const periodo = periodos.find((p) => p.id === Number(id));

    return (
        <div className="space-y-6">
            <div>
                <Link to="/" className="inline-flex items-center gap-1.5 mb-3 py-1 text-sm font-medium text-marca-700 hover:underline underline-offset-4">
                    <ArrowLeft size={16} aria-hidden="true" /> Inventario global
                </Link>
                <Cabecera titulo={periodo?.nombre ?? 'Periodo'} detalle={periodo ? `Del ${formatearFecha(periodo.fecha_inicio)} al ${formatearFecha(periodo.fecha_fin)}` : 'Detalle del periodo'}>
                    <select aria-label="Cambiar de periodo" value={id} onChange={(e) => navegar(`/periodos/${e.target.value}`)} className="campo sm:w-56">
                        {!periodo && <option value={id}>Elige un periodo</option>}
                        {periodos.map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                    </select>
                </Cabecera>
            </div>

            <Panel consulta={consulta} vacio={filas.length === 0} titulo="No hay productos para mostrar"
                pie={<Paginacion page={pagina} totalPages={pagination?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <TablaSemanas semanas={semanas} filas={filas} />
            </Panel>

            {consulta.data && !consulta.isPlaceholderData && (
                <>
                    <ResumenRutas titulo="Salidas por ruta" destinos={rutas_completas} conSemanas={semanas.length > 0} />
                    <ResumenRutas titulo="Salidas a terceros" destinos={terceros_completos} conSemanas={semanas.length > 0} />
                </>
            )}
        </div>
    );
}
