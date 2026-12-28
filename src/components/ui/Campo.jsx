/** Etiqueta asociada a su control, con ayuda opcional debajo. */
export default function Campo({ etiqueta, opcional, children, className = '' }) {
    return (
        <label className={`block ${className}`}>
            <span className="block mb-1.5 text-sm font-medium text-stone-700">
                {etiqueta}{opcional && <span className="font-normal text-stone-500"> (opcional)</span>}
            </span>
            {children}
        </label>
    );
}
