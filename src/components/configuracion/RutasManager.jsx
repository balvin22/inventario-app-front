import { useState } from 'react';
import api from '../../api/axios';
import { useAccion, useRutasTodas } from '../../api/consultas';
import { CONSTANCIA, SE_PUEDE_DESHACER } from '../../lib/avisos';
import Acciones from '../ui/Acciones';
import BotonGuardar from '../ui/BotonGuardar';
import Campo from '../ui/Campo';
import Inactivo from '../ui/Inactivo';
import Modal from '../ui/Modal';
import Panel from '../ui/Panel';
import Seccion from '../ui/Seccion';
import { useConfirmar } from '../ui/ConfirmarContext';

function RutaForm({ ruta, onClose }) {
    const [datos, setDatos] = useState({ nombre: ruta.nombre ?? '', descripcion: ruta.descripcion ?? '' });
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });
    const guardado = useAccion(
        () => (ruta.id ? api.put(`/rutas/${ruta.id}`, datos) : api.post('/rutas/', { ...datos, activa: true })),
        { exito: ruta.id ? 'Ruta actualizada' : 'Ruta creada', error: 'No se pudo guardar la ruta', alTerminar: onClose }
    );

    return (
        <Modal titulo={ruta.id ? 'Editar ruta' : 'Nueva ruta'} onClose={onClose}>
            <form onSubmit={(e) => { e.preventDefault(); guardado.mutate(); }} className="space-y-5">
                <Campo etiqueta="Nombre"><input required name="nombre" value={datos.nombre} onChange={cambiar} placeholder="Ej.: Ruta Norte" className="campo" data-inicial /></Campo>
                <Campo etiqueta="Descripción" opcional><textarea name="descripcion" rows={3} value={datos.descripcion} onChange={cambiar} className="campo resize-none" /></Campo>
                <BotonGuardar guardando={guardado.isPending} />
            </form>
        </Modal>
    );
}

export default function RutasManager() {
    const confirmar = useConfirmar();
    const consulta = useRutasTodas();
    const rutas = consulta.data ?? [];
    const [enEdicion, setEnEdicion] = useState(null);
    const cambio = useAccion((r) => api.post(`/rutas/${r.id}/${r.activa ? 'desactivar' : 'reactivar'}`), {
        exito: (r) => (r.activa ? 'Ruta desactivada' : 'Ruta reactivada'), error: 'No se pudo cambiar la ruta',
    });
    const desactivar = async (r) => {
        if (await confirmar({ titulo: 'Desactivar ruta', detalle: `Vas a desactivar «${r.nombre}».`, consecuencias: ['Dejará de aparecer como destino en salidas y despachos.', 'Sus movimientos se conservan, también en los reportes.', SE_PUEDE_DESHACER, CONSTANCIA], accion: 'Desactivar' })) cambio.mutate(r);
    };

    return (
        <Seccion titulo="Rutas" detalle="Destinos disponibles al registrar una salida." boton="Nueva ruta" onCrear={() => setEnEdicion({})}>
            <Panel consulta={consulta} vacio={rutas.length === 0} titulo="Todavía no hay rutas" detalle="Crea la primera para poder registrar salidas.">
                <ul className="divide-y divide-stone-200">
                    {rutas.map((r) => (
                        <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-stone-50">
                            <span className="min-w-0"><span className="block font-medium">{r.nombre}{!r.activa && <> <Inactivo>Inactiva</Inactivo></>}</span>{r.descripcion && <span className="text-sm text-stone-600">{r.descripcion}</span>}</span>
                            <Acciones de={r.nombre} onEdit={r.activa ? () => setEnEdicion(r) : undefined}
                                quitar={r.activa ? { texto: 'Desactivar', accion: () => desactivar(r) } : undefined}
                                recuperar={r.activa ? undefined : { texto: 'Reactivar', accion: () => cambio.mutate(r) }} />
                        </li>
                    ))}
                </ul>
            </Panel>
            {enEdicion && <RutaForm ruta={enEdicion} onClose={() => setEnEdicion(null)} />}
        </Seccion>
    );
}
