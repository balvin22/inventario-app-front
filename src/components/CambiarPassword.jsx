import { useState } from 'react';
import api from '../api/axios';
import { useAccion } from '../api/consultas';
import { useAuth } from '../context/AuthContext';
import BotonGuardar from './ui/BotonGuardar';
import Campo from './ui/Campo';
import Modal from './ui/Modal';

export default function CambiarPassword({ onClose }) {
    const { usuario } = useAuth();
    const [datos, setDatos] = useState({ actual: '', nueva: '', repetida: '' });
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });
    const distintas = datos.repetida !== '' && datos.nueva !== datos.repetida;
    const guardado = useAccion(() => api.post('/auth/cambiar-password', { actual: datos.actual, nueva: datos.nueva }), {
        exito: 'Contraseña actualizada', error: 'No se pudo cambiar la contraseña', alTerminar: onClose,
    });
    const enviar = (e) => {
        e.preventDefault();
        if (datos.nueva === datos.repetida && !guardado.isPending) guardado.mutate();
    };

    return (
        <Modal titulo="Cambiar contraseña" onClose={onClose}>
            <form onSubmit={enviar} className="space-y-5">
                {/* Para que el gestor de contraseñas sepa de qué cuenta se trata */}
                <input type="text" name="username" autoComplete="username" value={usuario.usuario} readOnly hidden />
                <Campo etiqueta="Contraseña actual"><input type="password" name="actual" required maxLength={128} autoComplete="current-password" value={datos.actual} onChange={cambiar} className="campo" data-inicial /></Campo>
                <Campo etiqueta="Contraseña nueva"><input type="password" name="nueva" required minLength={8} maxLength={128} placeholder="Mínimo 8 caracteres" autoComplete="new-password" value={datos.nueva} onChange={cambiar} className="campo" /></Campo>
                <Campo etiqueta="Repite la contraseña nueva"><input type="password" name="repetida" required maxLength={128} autoComplete="new-password" aria-invalid={distintas} value={datos.repetida} onChange={cambiar} className="campo" /></Campo>
                <p role="status" className="text-sm text-stone-600">{distintas ? <span className="text-red-700">Las contraseñas nuevas no coinciden.</span> : 'Se cerrará tu sesión en los demás dispositivos.'}</p>
                <BotonGuardar guardando={guardado.isPending}>Cambiar contraseña</BotonGuardar>
            </form>
        </Modal>
    );
}
