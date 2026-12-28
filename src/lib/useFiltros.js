import { useSearchParams } from 'react-router-dom';

/**
 * Filtros y página guardados en la dirección: sobreviven a recargar y se pueden compartir.
 * Cambiar un filtro vuelve a la primera página. Un valor vacío quita el filtro.
 */
export function useFiltros(nombres) {
    const [parametros, setParametros] = useSearchParams();
    const filtros = Object.fromEntries(nombres.map((n) => [n, parametros.get(n) ?? '']));
    const pagina = Math.max(1, parseInt(parametros.get('pagina')) || 1);

    const cambiar = (cambios) => setParametros((previos) => {
        const nuevos = new URLSearchParams(previos);
        nuevos.delete('pagina');
        Object.entries(cambios).forEach(([n, valor]) => (valor ? nuevos.set(n, valor) : nuevos.delete(n)));
        return nuevos;
    }, { replace: true });

    return {
        filtros, pagina, cambiar,
        irAPagina: (n) => cambiar({ pagina: n > 1 ? String(n) : '' }),
        limpiar: () => setParametros({}, { replace: true }),
        hayFiltros: nombres.some((n) => filtros[n]),
    };
}
