import { useState, useEffect } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';

const FORM_VACIO = { usuario: '', nombre: '', password: '', rol: 'operador' };

const mensajeError = (error, porDefecto) => {
    const detail = error.response?.data?.detail;
    return typeof detail === 'string' ? detail : porDefecto;
};

export function useUsuarios() {
    const [usuarios, setUsuarios] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState(FORM_VACIO);
    const [editingId, setEditingId] = useState(null);

    const cargarUsuarios = () => api.get('/usuarios/')
        .then((res) => setUsuarios(res.data))
        .catch(() => toast.error('Error cargando usuarios'));

    useEffect(() => { cargarUsuarios(); }, []);

    const abrirCrear = () => {
        setEditingId(null);
        setFormData(FORM_VACIO);
        setShowModal(true);
    };

    const abrirEditar = (u) => {
        setEditingId(u.id);
        setFormData({ usuario: u.usuario, nombre: u.nombre, password: '', rol: u.rol });
        setShowModal(true);
    };

    const guardarUsuario = async (e) => {
        e.preventDefault();
        try {
            if (editingId) {
                const cambios = { nombre: formData.nombre, rol: formData.rol };
                if (formData.password) cambios.password = formData.password;
                await api.patch(`/usuarios/${editingId}`, cambios);
            } else {
                await api.post('/usuarios/', formData);
            }
            toast.success('Usuario guardado');
            setShowModal(false);
            cargarUsuarios();
        } catch (error) {
            toast.error(mensajeError(error, 'Error guardando usuario'));
        }
    };

    const cambiarActivo = async (u) => {
        if (u.activo && !window.confirm(`¿Desactivar a ${u.nombre}? Se cerrarán sus sesiones.`)) return;
        try {
            await api.patch(`/usuarios/${u.id}`, { activo: !u.activo });
            toast.success(u.activo ? 'Usuario desactivado' : 'Usuario activado');
            cargarUsuarios();
        } catch (error) {
            toast.error(mensajeError(error, 'Error actualizando usuario'));
        }
    };

    return {
        usuarios, showModal, setShowModal,
        formData, setFormData, editingId,
        abrirCrear, abrirEditar, guardarUsuario, cambiarActivo
    };
}
