import { useEffect, useState } from 'react';

const leer = (clave) => {
    try {
        return JSON.parse(sessionStorage.getItem(clave));
    } catch {
        return null;
    }
};

/**
 * Estado que sobrevive a recargar o cambiar de página dentro de la misma pestaña.
 * Devuelve [datos, setDatos, recuperado, borrar]. Con hayAlgo se decide si merece la pena guardarlo.
 */
export function useBorrador(clave, inicial, hayAlgo) {
    const [guardado] = useState(() => leer(clave));
    const [recuperado, setRecuperado] = useState(Boolean(guardado));
    const [datos, setDatos] = useState(() => ({ ...inicial(), ...guardado }));

    useEffect(() => {
        if (hayAlgo(datos)) sessionStorage.setItem(clave, JSON.stringify(datos));
        else sessionStorage.removeItem(clave);
    }, [clave, datos, hayAlgo]);

    const borrar = () => {
        sessionStorage.removeItem(clave);
        setRecuperado(false);
        setDatos(inicial());
    };
    return [datos, setDatos, recuperado, borrar];
}
