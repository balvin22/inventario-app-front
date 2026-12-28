import { useEffect, useState } from 'react';

/** true cuando algo lleva activo más de unos segundos (el servidor gratuito se apaga sin uso y tarda en despertar). */
export function useEspera(activa, ms = 3000) {
    const [tarda, setTarda] = useState(false);
    useEffect(() => {
        if (!activa) return;
        const temporizador = setTimeout(() => setTarda(true), ms);
        return () => {
            clearTimeout(temporizador);
            setTarda(false);
        };
    }, [activa, ms]);
    return tarda;
}
