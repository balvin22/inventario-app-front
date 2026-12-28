import { useCallback, useState } from 'react';
import Modal from './Modal';
import { ConfirmarContext } from './ConfirmarContext';

export default function ConfirmarProvider({ children }) {
    const [pregunta, setPregunta] = useState(null);
    const confirmar = useCallback((datos) => new Promise((responder) => setPregunta({ ...datos, responder })), []);
    const responder = (valor) => {
        pregunta.responder(valor);
        setPregunta(null);
    };

    return (
        <ConfirmarContext.Provider value={confirmar}>
            {children}
            {pregunta && (
                <Modal titulo={pregunta.titulo} onClose={() => responder(false)}>
                    <div className="text-stone-600">{pregunta.detalle}</div>
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 mt-6">
                        <button type="button" data-inicial className="btn btn-claro" onClick={() => responder(false)}>Cancelar</button>
                        <button type="button" className={`btn ${pregunta.positiva ? 'btn-primario' : 'btn-peligro'}`} onClick={() => responder(true)}>{pregunta.accion}</button>
                    </div>
                </Modal>
            )}
        </ConfirmarContext.Provider>
    );
}
