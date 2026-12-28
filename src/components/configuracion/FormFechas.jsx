import { useState } from 'react';
import api from '../../api/axios';
import { useAccion } from '../../api/consultas';
import BotonGuardar from '../ui/BotonGuardar';
import Campo from '../ui/Campo';
import Modal from '../ui/Modal';

// Si el día no cambió se conserva el valor original, con su hora
const conHora = (dia, original, hora) => (original?.slice(0, 10) === dia ? original : `${dia}T${hora}`);

/** Formulario de periodos y semanas: un campo propio (nombre o número) y dos fechas. */
export default function FormFechas({ que, elemento, campo, url, extra, onClose }) {
    const [datos, setDatos] = useState({
        [campo.nombre]: elemento[campo.nombre] ?? '',
        inicio: elemento.fecha_inicio?.slice(0, 10) ?? '',
        fin: elemento.fecha_fin?.slice(0, 10) ?? '',
    });
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

    const guardado = useAccion(() => {
        const cuerpo = {
            ...extra,
            [campo.nombre]: datos[campo.nombre],
            fecha_inicio: conHora(datos.inicio, elemento.fecha_inicio, '00:00:00'),
            fecha_fin: conHora(datos.fin, elemento.fecha_fin, '23:59:59'),
        };
        return elemento.id ? api.put(url, cuerpo) : api.post(url, cuerpo);
    }, { exito: `${que} guardado`.replace('Semana guardado', 'Semana guardada'), error: 'No se pudo guardar. Revisa los datos.', alTerminar: onClose });

    return (
        <Modal titulo={elemento.id ? `Editar ${que.toLowerCase()}` : `Añadir ${que.toLowerCase()}`} onClose={onClose}>
            <form onSubmit={(e) => { e.preventDefault(); guardado.mutate(); }} className="space-y-5">
                <Campo etiqueta={campo.etiqueta}><input required name={campo.nombre} value={datos[campo.nombre]} onChange={cambiar} className="campo" data-inicial {...campo.props} /></Campo>
                <div className="grid sm:grid-cols-2 gap-4">
                    <Campo etiqueta="Primer día"><input type="date" required name="inicio" value={datos.inicio} onChange={cambiar} className="campo" /></Campo>
                    <Campo etiqueta="Último día"><input type="date" required name="fin" min={datos.inicio} value={datos.fin} onChange={cambiar} className="campo" /></Campo>
                </div>
                <BotonGuardar guardando={guardado.isPending} />
            </form>
        </Modal>
    );
}
