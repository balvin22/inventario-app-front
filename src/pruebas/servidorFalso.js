import { AxiosError } from 'axios';
import api from '../api/axios';

/**
 * Sustituye la red por respuestas fijas; el resto del cliente Axios (interceptores incluidos) es el real.
 * rutas: { 'GET /productos/': datos | (config) => datos }. Para fallar: () => { throw fallo(401, 'detalle') }
 * Devuelve la lista de peticiones recibidas.
 */
export function simularServidor(rutas) {
    const peticiones = [];
    api.defaults.adapter = async (config) => {
        const clave = `${config.method.toUpperCase()} ${config.url}`;
        const cuerpo = config.data ? JSON.parse(config.data) : undefined;
        peticiones.push({ clave, cuerpo, params: config.params, autorizacion: config.headers.Authorization });
        const responder = (status, data) => ({ status, data, config, headers: {}, statusText: '' });

        if (!(clave in rutas)) throw new Error(`Petición sin simular: ${clave}`);
        try {
            const ruta = rutas[clave];
            return responder(200, typeof ruta === 'function' ? ruta({ cuerpo, params: config.params }) : ruta);
        } catch (error) {
            if (!error.status) throw error;
            throw new AxiosError('Error simulado', undefined, config, null, responder(error.status, { detail: error.detail }));
        }
    };
    return peticiones;
}

export const fallo = (status, detail) => Object.assign(new Error(detail), { status, detail });
