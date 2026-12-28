import { QueryClient, keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from './axios';
import { mensajeError } from '../lib/formato';

export const crearCliente = () => new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            // Solo se reintenta lo que puede arreglarse solo: cortes de red y errores del servidor
            retry: (intentos, error) => intentos < 2 && (!error.response || error.response.status >= 500),
        },
    },
});

/** Lee datos del servidor con memoria. Las peticiones que ya no hacen falta se cancelan. */
export const useDatos = (url, params, opciones) => useQuery({
    queryKey: [url, params],
    queryFn: ({ signal }) => api.get(url, { params, signal }).then((res) => res.data),
    ...opciones,
});

/** Igual que useDatos, pero mantiene la página anterior a la vista mientras llega la nueva. */
export const usePagina = (url, params) => useDatos(url, params, { placeholderData: keepPreviousData });

export const useProductosTodos = () => useDatos('/productos/', { limit: 2000 }, { select: (res) => res.data });
export const usePeriodos = () => useDatos('/periodos/');
export const useRutas = () => useDatos('/rutas/');
export const useSemanas = (periodoId) => useDatos(`/periodos/${periodoId}/semanas`, undefined, { enabled: Boolean(periodoId) });

/** Periodo del movimiento más reciente: casi siempre es también el del siguiente. */
export function usePeriodoReciente() {
    const { data } = useDatos('/movimientos/', { page: 1, limit: 1 });
    return data?.data[0]?.periodo_id ?? '';
}

/** Ejecuta un cambio, avisa del resultado y actualiza lo que esté en pantalla. */
export function useAccion(ejecutar, { exito, error, alTerminar, alFallar }) {
    const cliente = useQueryClient();
    return useMutation({
        mutationFn: ejecutar,
        onSuccess: (_, datos) => {
            cliente.invalidateQueries();
            toast.success(typeof exito === 'function' ? exito(datos) : exito);
            alTerminar?.(datos);
        },
        onError: (fallo) => {
            toast.error(mensajeError(fallo, error));
            alFallar?.(fallo);
        },
    });
}
