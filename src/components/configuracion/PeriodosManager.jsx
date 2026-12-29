import { useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import api from '../../api/axios';
import { useAccion, usePeriodos, useSemanas } from '../../api/consultas';
import { formatearFecha } from '../../lib/formato';
import { CONSTANCIA, SE_PUEDE_DESHACER } from '../../lib/avisos';
import Acciones from '../ui/Acciones';
import Inactivo from '../ui/Inactivo';
import Panel from '../ui/Panel';
import Seccion from '../ui/Seccion';
import { useConfirmar } from '../ui/ConfirmarContext';
import FormFechas from './FormFechas';

const NOMBRE = { nombre: 'nombre', etiqueta: 'Nombre', props: { placeholder: 'Ej.: Enero 2026' } };
const NUMERO = { nombre: 'numero', etiqueta: 'Número de semana', props: { type: 'number', min: 1, inputMode: 'numeric' } };
const rango = (x) => `${formatearFecha(x.fecha_inicio)} – ${formatearFecha(x.fecha_fin)}`;

function Semanas({ periodo }) {
    const confirmar = useConfirmar();
    const consulta = useSemanas(periodo.id);
    const semanas = consulta.data ?? [];
    const [enEdicion, setEnEdicion] = useState(null);
    const borrado = useAccion((s) => api.delete(`/periodos/semanas/${s.id}`), { exito: 'Semana eliminada', error: 'No se pudo eliminar la semana' });
    const eliminar = async (s) => {
        if (await confirmar({ titulo: 'Eliminar semana', detalle: `Vas a eliminar la semana ${s.numero} de «${periodo.nombre}».`, irreversible: true,
            consecuencias: ['No se puede deshacer: habría que crearla otra vez.', 'Si tiene movimientos, el sistema no dejará eliminarla.', CONSTANCIA], accion: 'Eliminar' })) borrado.mutate(s);
    };

    return (
        <div className="px-4 pb-4 sm:pl-14">
            {consulta.isPending && <p className="py-2 text-sm text-stone-600">Cargando semanas…</p>}
            {consulta.isError && <p className="py-2 text-sm text-red-800">No se pudieron cargar las semanas.</p>}
            {consulta.data?.length === 0 && <p className="py-2 text-sm text-stone-600">Este periodo no tiene semanas.</p>}
            <ul className="divide-y divide-stone-200">
                {semanas.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-1 text-sm">
                        <span><b className="font-medium">Semana {s.numero}</b> <span className="block sm:inline sm:ml-3 text-stone-600">{rango(s)}</span></span>
                        <Acciones de={`semana ${s.numero}`} onEdit={() => setEnEdicion(s)} onDelete={() => eliminar(s)} />
                    </li>
                ))}
            </ul>
            <button type="button" onClick={() => setEnEdicion({ numero: Math.max(0, ...semanas.map((s) => s.numero)) + 1 })} className="btn btn-claro mt-2"><Plus size={16} aria-hidden="true" /> Añadir semana</button>
            {enEdicion && (
                <FormFechas que="Semana" elemento={enEdicion} campo={NUMERO} extra={{ periodo_id: periodo.id }} onClose={() => setEnEdicion(null)}
                    url={enEdicion.id ? `/periodos/semanas/${enEdicion.id}` : `/periodos/${periodo.id}/semanas`} />
            )}
        </div>
    );
}

export default function PeriodosManager() {
    const confirmar = useConfirmar();
    const consulta = usePeriodos();
    const periodos = consulta.data ?? [];
    const [abierto, setAbierto] = useState(null);
    const [enEdicion, setEnEdicion] = useState(null);
    const cambio = useAccion((p) => api.post(`/periodos/${p.id}/${p.activo ? 'desactivar' : 'reactivar'}`), {
        exito: (p) => (p.activo ? 'Periodo desactivado' : 'Periodo reactivado'), error: 'No se pudo cambiar el periodo',
    });
    const desactivar = async (p) => {
        if (await confirmar({ titulo: 'Desactivar periodo', detalle: `Vas a desactivar «${p.nombre}».`,
            consecuencias: ['No se podrá elegir en entradas, salidas, despachos ni ajustes.', 'Sus semanas, movimientos y saldos se conservan y se pueden consultar.', SE_PUEDE_DESHACER, CONSTANCIA], accion: 'Desactivar' })) cambio.mutate(p);
    };

    return (
        <Seccion titulo="Periodos" detalle="Abre un periodo para ver y editar sus semanas." boton="Nuevo periodo" onCrear={() => setEnEdicion({})}>
            <Panel consulta={consulta} vacio={periodos.length === 0} titulo="Todavía no hay periodos" detalle="Crea el primero para poder registrar movimientos.">
                <ul className="divide-y divide-stone-200">
                    {periodos.map((p) => (
                        <li key={p.id}>
                            <div className="flex items-center gap-2 pr-3 hover:bg-stone-50">
                                <button type="button" aria-expanded={abierto === p.id} onClick={() => setAbierto(abierto === p.id ? null : p.id)} className="flex-1 flex items-center gap-4 p-4 text-left">
                                    <ChevronDown size={20} aria-hidden="true" className={`shrink-0 text-stone-500 transition-transform ${abierto === p.id ? '' : '-rotate-90'}`} />
                                    <span><span className="block font-medium">{p.nombre}{!p.activo && <> <Inactivo /></>}</span><span className="text-sm text-stone-600">{rango(p)}</span></span>
                                </button>
                                <Acciones de={p.nombre} onEdit={() => setEnEdicion(p)}
                                    quitar={p.activo ? { texto: 'Desactivar', accion: () => desactivar(p) } : undefined}
                                    recuperar={p.activo ? undefined : { texto: 'Reactivar', accion: () => cambio.mutate(p) }} />
                            </div>
                            {abierto === p.id && <Semanas periodo={p} />}
                        </li>
                    ))}
                </ul>
            </Panel>
            {enEdicion && (
                <FormFechas que="Periodo" elemento={enEdicion} campo={NOMBRE} extra={{ activo: enEdicion.activo ?? true }} onClose={() => setEnEdicion(null)}
                    url={enEdicion.id ? `/periodos/${enEdicion.id}` : '/periodos/'} />
            )}
        </Seccion>
    );
}
