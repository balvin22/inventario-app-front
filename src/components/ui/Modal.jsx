import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const ENFOCABLES = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

export default function Modal({ titulo, onClose, children, ancho = 'sm:max-w-md' }) {
    const panel = useRef(null);
    const tituloId = useId();

    useEffect(() => {
        const anterior = document.activeElement;
        const desplazamiento = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        if (!panel.current.contains(anterior)) {
            (panel.current.querySelector('[data-inicial]') ?? panel.current).focus();
        }
        return () => {
            document.body.style.overflow = desplazamiento;
            anterior?.focus?.();
        };
    }, []);

    const alPulsar = (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
        }
        if (e.key !== 'Tab') return;
        // El foco no debe salir de la ventana mientras está abierta
        const elementos = panel.current.querySelectorAll(ENFOCABLES);
        const [primero, ultimo] = [elementos[0], elementos[elementos.length - 1]];
        if (e.shiftKey && (document.activeElement === primero || document.activeElement === panel.current)) {
            e.preventDefault();
            ultimo.focus();
        } else if (!e.shiftKey && document.activeElement === ultimo) {
            e.preventDefault();
            primero.focus();
        }
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-marca-950/50 sm:p-4 animate-aparecer" onKeyDown={alPulsar}>
            <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={tituloId} tabIndex={-1}
                className={`flex flex-col w-full ${ancho} max-h-[92dvh] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl animate-subir outline-none`}>
                <div className="flex items-center justify-between gap-4 pl-6 pr-4 py-3 border-b border-stone-200">
                    <h2 id={tituloId} className="text-lg font-semibold">{titulo}</h2>
                    <button type="button" onClick={onClose} className="btn-icono" aria-label="Cerrar"><X size={20} /></button>
                </div>
                <div className="p-6 overflow-y-auto pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
            </div>
        </div>,
        document.body
    );
}
