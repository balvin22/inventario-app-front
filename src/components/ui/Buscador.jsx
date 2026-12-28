import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';

/** Avisa cuando se deja de escribir, para no consultar en cada tecla. */
export default function Buscador({ valor, onBuscar, placeholder }) {
    const [texto, setTexto] = useState(valor);
    const [ultimo, setUltimo] = useState(valor);
    const temporizador = useRef(null);

    // El filtro cambió desde fuera (por ejemplo, con «Limpiar»)
    if (valor !== ultimo) {
        setUltimo(valor);
        if (valor !== texto.trim()) setTexto(valor);
    }

    useEffect(() => () => clearTimeout(temporizador.current), []);

    const escribir = (e) => {
        const nuevo = e.target.value;
        setTexto(nuevo);
        clearTimeout(temporizador.current);
        temporizador.current = setTimeout(() => onBuscar(nuevo.trim()), 350);
    };

    return (
        <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" aria-hidden="true" />
            <input type="search" aria-label={placeholder} placeholder={placeholder} value={texto} onChange={escribir} className="campo pl-10" />
        </div>
    );
}
