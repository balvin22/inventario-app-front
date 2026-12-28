import { useState, useEffect, useCallback } from 'react';
import api, { obtenerToken, guardarToken, borrarToken, EVENTO_SESION_EXPIRADA } from '../api/axios';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
    const [usuario, setUsuario] = useState(null);
    // 'cargando' | 'listo' | 'sin_conexion'
    const [estado, setEstado] = useState(() => (obtenerToken() ? 'cargando' : 'listo'));

    // Recupera la sesión guardada. Un 401 la descarta (interceptor); un fallo de red no.
    const recuperarSesion = useCallback(() => api.get('/auth/me')
        .then((res) => {
            setUsuario(res.data);
            setEstado('listo');
        })
        .catch((error) => {
            setEstado(error.response?.status === 401 ? 'listo' : 'sin_conexion');
        }), []);

    useEffect(() => {
        if (obtenerToken()) recuperarSesion();
    }, [recuperarSesion]);

    useEffect(() => {
        const alExpirar = () => setUsuario(null);
        window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
        return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    }, []);

    const reintentar = () => {
        setEstado('cargando');
        recuperarSesion();
    };

    const iniciarSesion = async (nombreUsuario, password) => {
        const res = await api.post('/auth/login', { usuario: nombreUsuario, password });
        guardarToken(res.data.token);
        setUsuario(res.data.usuario);
    };

    const cerrarSesion = async () => {
        try {
            await api.post('/auth/logout');
        } catch (error) {
            console.error('No se pudo cerrar la sesión en el servidor', error);
        }
        borrarToken();
        setUsuario(null);
    };

    const valor = {
        usuario, estado, reintentar, iniciarSesion, cerrarSesion,
        esAdmin: usuario?.rol === 'admin',
    };

    return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
