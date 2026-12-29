import { X } from 'lucide-react';
import { useRutasTodas, useSemanas } from '../../api/consultas';
import { nombreConEstado } from '../../lib/estados';
import Buscador from '../ui/Buscador';
import Segmentos from '../ui/Segmentos';

const TIPOS = [{ valor: '', texto: 'Todos' }, { valor: 'entrada', texto: 'Entradas' }, { valor: 'salida', texto: 'Salidas' }, { valor: 'ajuste', texto: 'Ajustes' }];

export default function MovimientosToolbar({ filtros, cambiar, limpiar, hayFiltros, periodos, terceros }) {
    const { data: rutas = [] } = useRutasTodas();
    const { data: semanas = [] } = useSemanas(filtros.periodo);

    return (
        <div className="space-y-3">
            <div className="flex flex-col lg:flex-row gap-3">
                <Segmentos etiqueta="Tipo de movimiento" nombre="filtro-tipo" valor={filtros.tipo} onChange={(tipo) => cambiar({ tipo })} opciones={TIPOS} />
                <div className="flex-1"><Buscador valor={filtros.buscar} onBuscar={(buscar) => cambiar({ buscar })} placeholder="Buscar producto" /></div>
            </div>
            <div className="grid grid-cols-2 lg:flex gap-3 lg:*:w-56">
                <select aria-label="Periodo" value={filtros.periodo} onChange={(e) => cambiar({ periodo: e.target.value, semana: '' })} className="campo">
                    <option value="">Periodo: todos</option>
                    {periodos.map((p) => <option key={p.id} value={p.id}>{nombreConEstado(p)}</option>)}
                </select>
                {semanas.length > 0 && (
                    <select aria-label="Semana" value={filtros.semana} onChange={(e) => cambiar({ semana: e.target.value })} className="campo">
                        <option value="">Semana: todas</option>
                        {semanas.map((s) => <option key={s.id} value={s.id}>Semana {s.numero}</option>)}
                    </select>
                )}
                <select aria-label="Destino" value={filtros.destino} onChange={(e) => cambiar({ destino: e.target.value })} className="campo">
                    <option value="">Destino: todos</option>
                    {rutas.map((r) => <option key={r.id} value={r.nombre}>{nombreConEstado(r)}</option>)}
                    <option value={terceros}>Terceros</option>
                </select>
                <select aria-label="Estado" value={filtros.estado} onChange={(e) => cambiar({ estado: e.target.value })} className="campo">
                    <option value="">Estado: todos</option>
                    <option value="vigente">Solo vigentes</option>
                    <option value="anulado">Solo anulados</option>
                </select>
                {hayFiltros && <button type="button" onClick={limpiar} className="btn btn-claro lg:w-auto!"><X size={16} aria-hidden="true" /> Limpiar</button>}
            </div>
        </div>
    );
}
