import { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { obtenerToken, guardarToken, borrarToken, EVENTO_SESION_EXPIRADA } from '../api/axios';
import { permisosDe } from '../lib/roles';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
    const cliente = useQueryClient();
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
        const alExpirar = () => {
            cliente.clear();
            setUsuario(null);
        };
        window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
        return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    }, [cliente]);

    const reintentar = () => {
        setEstado('cargando');
        recuperarSesion();
    };

    const iniciarSesion = async (nombreUsuario, password) => {
        const res = await api.post('/auth/login', { usuario: nombreUsuario, password });
        guardarToken(res.data.token);
        setUsuario(res.data.usuario);
    };

    const cerrarSesion = () => {
        // Se sale al momento, aunque el servidor tarde en responder. Lo consultado no queda en memoria.
        api.post('/auth/logout', null, { headers: { Authorization: `Bearer ${obtenerToken()}` } })
            .catch((error) => console.error('No se pudo cerrar la sesión en el servidor', error));
        borrarToken();
        cliente.clear();
        setUsuario(null);
    };

    const valor = {
        usuario, estado, reintentar, iniciarSesion, cerrarSesion,
        ...permisosDe(usuario),
    };

    return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
