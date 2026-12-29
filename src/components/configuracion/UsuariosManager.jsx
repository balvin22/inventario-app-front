import { useState } from 'react';
import { UserCheck, UserX } from 'lucide-react';
import api from '../../api/axios';
import { useAccion, useDatos } from '../../api/consultas';
import { useAuth } from '../../context/AuthContext';
import { ROLES, nombreRol } from '../../lib/roles';
import Acciones from '../ui/Acciones';
import BotonGuardar from '../ui/BotonGuardar';
import Campo from '../ui/Campo';
import Modal from '../ui/Modal';
import Panel from '../ui/Panel';
import Seccion from '../ui/Seccion';
import { useConfirmar } from '../ui/ConfirmarContext';

function UsuarioForm({ cuenta, esPropia, onClose }) {
    const editando = Boolean(cuenta.id);
    const [datos, setDatos] = useState({ nombre: cuenta.nombre ?? '', usuario: cuenta.usuario ?? '', password: '', rol: cuenta.rol ?? 'operador' });
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });
    const guardado = useAccion(() => {
        if (!editando) return api.post('/usuarios/', datos);
        const cambios = { nombre: datos.nombre, rol: datos.rol };
        if (datos.password) cambios.password = datos.password;
        return api.patch(`/usuarios/${cuenta.id}`, cambios);
    }, { exito: 'Usuario guardado', error: 'No se pudo guardar el usuario', alTerminar: onClose });

    return (
        <Modal titulo={editando ? 'Editar usuario' : 'Nuevo usuario'} onClose={onClose}>
            <form onSubmit={(e) => { e.preventDefault(); guardado.mutate(); }} className="space-y-5">
                <Campo etiqueta="Nombre"><input required name="nombre" maxLength={100} value={datos.nombre} onChange={cambiar} className="campo" data-inicial /></Campo>
                <Campo etiqueta="Usuario para entrar"><input required name="usuario" minLength={3} maxLength={50} disabled={editando} autoComplete="off" autoCapitalize="none" value={datos.usuario} onChange={cambiar} className="campo" /></Campo>
                <Campo etiqueta={editando ? 'Contraseña nueva' : 'Contraseña'} opcional={editando}>
                    <input type="password" name="password" required={!editando} minLength={8} maxLength={128} autoComplete="new-password" placeholder="Mínimo 8 caracteres" value={datos.password} onChange={cambiar} className="campo" />
                </Campo>
                <Campo etiqueta="Rol">
                    <select name="rol" disabled={esPropia} value={datos.rol} onChange={cambiar} className="campo">
                        {Object.entries(ROLES).map(([id, r]) => <option key={id} value={id}>{r.nombre}</option>)}
                    </select>
                </Campo>
                <p aria-live="polite" className="-mt-3 text-sm text-stone-600">{ROLES[datos.rol].detalle}</p>
                <BotonGuardar guardando={guardado.isPending} />
            </form>
        </Modal>
    );
}

export default function UsuariosManager() {
    const { usuario: actual } = useAuth();
    const confirmar = useConfirmar();
    const consulta = useDatos('/usuarios/');
    const usuarios = consulta.data ?? [];
    const [enEdicion, setEnEdicion] = useState(null);
    const estado = useAccion((u) => api.patch(`/usuarios/${u.id}`, { activo: !u.activo }), {
        exito: (u) => (u.activo ? 'Usuario desactivado' : 'Usuario activado'), error: 'No se pudo cambiar el usuario',
    });
    const cambiarActivo = async (u) => {
        if (!u.activo || await confirmar({ titulo: 'Desactivar usuario', detalle: `${u.nombre} no podrá entrar y se cerrarán sus sesiones. Sus registros se conservan.`, accion: 'Desactivar' })) estado.mutate(u);
    };

    return (
        <Seccion titulo="Usuarios" detalle="Quién puede entrar y con qué permisos." boton="Nuevo usuario" onCrear={() => setEnEdicion({})}>
            <Panel consulta={consulta} vacio={false}>
                <ul className="divide-y divide-stone-200">
                    {usuarios.map((u) => (
                        <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-stone-50">
                            <span className={`min-w-0 ${u.activo ? '' : 'text-stone-500'}`}>
                                <span className="block font-medium truncate">{u.nombre}{u.id === actual.id && <span className="font-normal text-stone-500"> (tú)</span>}</span>
                                <span className="text-sm text-stone-600">{u.usuario} · {nombreRol(u.rol)}{!u.activo && ' · Inactivo'}</span>
                            </span>
                            <span className="flex shrink-0">
                                <Acciones de={u.nombre} onEdit={() => setEnEdicion(u)} />
                                {u.id !== actual.id && (
                                    <button type="button" onClick={() => cambiarActivo(u)} className="btn-icono" title={u.activo ? 'Desactivar' : 'Activar'} aria-label={`${u.activo ? 'Desactivar' : 'Activar'} a ${u.nombre}`}>
                                        {u.activo ? <UserX size={18} /> : <UserCheck size={18} />}
                                    </button>
                                )}
                            </span>
                        </li>
                    ))}
                </ul>
            </Panel>
            {enEdicion && <UsuarioForm cuenta={enEdicion} esPropia={enEdicion.id === actual.id} onClose={() => setEnEdicion(null)} />}
        </Seccion>
    );
}
