import { Plus } from 'lucide-react';

export default function Seccion({ titulo, detalle, boton, onCrear, children }) {
    return (
        <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">{titulo}</h2>
                    <p className="text-sm text-stone-600">{detalle}</p>
                </div>
                {boton && <button type="button" onClick={onCrear} className="btn btn-primario"><Plus size={18} aria-hidden="true" /> {boton}</button>}
            </div>
            {children}
        </section>
    );
}
