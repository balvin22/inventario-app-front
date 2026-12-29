import { useCallback, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import Campo from './Campo';
import Modal from './Modal';
import { ConfirmarContext } from './ConfirmarContext';

export default function ConfirmarProvider({ children }) {
    const [pregunta, setPregunta] = useState(null);
    const [entendido, setEntendido] = useState(false);
    const [motivo, setMotivo] = useState('');
    const confirmar = useCallback((datos) => new Promise((responder) => { setEntendido(false); setMotivo(''); setPregunta({ ...datos, responder }); }), []);
    const responder = (valor) => {
        pregunta.responder(valor);
        setPregunta(null);
    };
    const falta = pregunta && ((pregunta.irreversible && !entendido) || (pregunta.pideMotivo && motivo.trim().length < 3));

    return (
        <ConfirmarContext.Provider value={confirmar}>
            {children}
            {pregunta && (
                <Modal titulo={pregunta.titulo} onClose={() => responder(false)}>
                    <div className="text-stone-600">{pregunta.detalle}</div>
                    {pregunta.consecuencias && (
                        <div className={`mt-4 p-4 rounded-lg text-sm ${pregunta.irreversible ? 'bg-red-50 text-red-900' : 'bg-amber-100 text-amber-900'}`}>
                            <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="shrink-0" aria-hidden="true" /> Qué va a pasar</p>
                            <ul className="mt-2 pl-5 space-y-1.5 list-disc">{pregunta.consecuencias.map((c) => <li key={c}>{c}</li>)}</ul>
                        </div>
                    )}
                    {pregunta.pideMotivo && (
                        <Campo etiqueta="Motivo" className="mt-4">
                            <textarea rows={2} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ej.: se registró dos veces" className="campo resize-none" data-inicial />
                        </Campo>
                    )}
                    {pregunta.irreversible && (
                        <label className="flex items-center gap-3 mt-4 min-h-11 font-medium cursor-pointer">
                            <input type="checkbox" checked={entendido} onChange={(e) => setEntendido(e.target.checked)} className="size-5 shrink-0 accent-red-700" />
                            Entiendo lo que va a pasar
                        </label>
                    )}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
                        <button type="button" data-inicial={pregunta.pideMotivo ? undefined : ''} className="btn btn-claro" onClick={() => responder(false)}>Cancelar</button>
                        <button type="button" disabled={falta} className={`btn ${pregunta.positiva ? 'btn-primario' : 'btn-peligro'}`} onClick={() => responder(pregunta.pideMotivo ? motivo.trim() : true)}>{pregunta.accion}</button>
                    </div>
                </Modal>
            )}
        </ConfirmarContext.Provider>
    );
}
