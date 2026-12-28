import { useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { descargarArchivo, mensajeError, plural } from '../../lib/formato';
import Campo from '../ui/Campo';
import Modal from '../ui/Modal';

const PERSONAS = [
    { titulo: 'Quien entrega', nombre: 'responsable_entrega_nombre', cargo: 'responsable_entrega_cargo' },
    { titulo: 'Quien recibe', nombre: 'responsable_recibe_nombre', cargo: 'responsable_recibe_cargo' },
];

export default function ActaDashboardModal({ filtros, total, onClose }) {
    const [datos, setDatos] = useState(() => ({
        responsable_entrega_nombre: '', responsable_entrega_cargo: '',
        responsable_recibe_nombre: '', responsable_recibe_cargo: '',
        project_name: 'Inventario Global Consolidado',
        folio_id: `INV-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000)}`,
    }));
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

    const acta = useMutation({
        mutationFn: () => api.post('/reportes/descargar-acta-pdf', { ...datos, ...filtros }, { responseType: 'blob' }),
        onSuccess: (res) => {
            descargarArchivo(res.data, `Acta_Global_${datos.folio_id}.pdf`);
            toast.success('Acta descargada');
            onClose();
        },
        onError: (error) => toast.error(mensajeError(error, 'No se pudo generar el acta')),
    });

    return (
        <Modal titulo="Acta de inventario" onClose={onClose} ancho="sm:max-w-xl">
            <form onSubmit={(e) => { e.preventDefault(); acta.mutate(); }} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                    {PERSONAS.map((p, i) => (
                        <fieldset key={p.titulo} className="space-y-3">
                            <legend className="mb-2 font-semibold">{p.titulo}</legend>
                            <Campo etiqueta="Nombre"><input required name={p.nombre} value={datos[p.nombre]} onChange={cambiar} className="campo" data-inicial={i === 0 ? '' : undefined} /></Campo>
                            <Campo etiqueta="Cargo"><input required name={p.cargo} value={datos[p.cargo]} onChange={cambiar} className="campo" /></Campo>
                        </fieldset>
                    ))}
                </div>
                <Campo etiqueta="Proyecto"><input required name="project_name" value={datos.project_name} onChange={cambiar} className="campo" /></Campo>
                <p className="text-sm text-stone-600">
                    El acta incluirá {plural(total, 'producto', 'productos')}: todos los que coinciden con los filtros de la tabla.
                </p>
                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                    <button type="button" onClick={onClose} className="btn btn-claro">Cancelar</button>
                    <button disabled={acta.isPending} className="btn btn-primario">
                        {acta.isPending ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : <FileText size={18} aria-hidden="true" />}
                        {acta.isPending ? 'Generando…' : 'Descargar acta'}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
