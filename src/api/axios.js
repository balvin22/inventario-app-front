import axios from 'axios';

// Lógica inteligente:
// 1. ¿Existe una variable de entorno llamada VITE_API_URL? (En Vercel SÍ existirá).
// 2. Si no existe, asume que estás desarrollando en local y usa el 127.0.0.1.
const baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

const CLAVE_TOKEN = 'inventario_token';
export const EVENTO_SESION_EXPIRADA = 'sesion-expirada';

export const obtenerToken = () => localStorage.getItem(CLAVE_TOKEN);
export const guardarToken = (token) => localStorage.setItem(CLAVE_TOKEN, token);
export const borrarToken = () => localStorage.removeItem(CLAVE_TOKEN);

const api = axios.create({
    baseURL: baseURL,
});

api.interceptors.request.use((config) => {
    const token = obtenerToken();
    if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// Si el servidor rechaza la sesión vigente, se vuelve al inicio de sesión.
// Se compara el token para ignorar respuestas tardías de una sesión anterior.
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const token = obtenerToken();
        const enviado = error.config?.headers?.Authorization;
        if (error.response?.status === 401 && token && enviado === `Bearer ${token}`) {
            borrarToken();
            window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }
        return Promise.reject(error);
    }
);

export default api;
