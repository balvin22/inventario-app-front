import { Users, Plus, Pencil, UserCheck, UserX } from 'lucide-react';
import Modal from '../Modal';
import { useAuth } from '../../context/AuthContext';
import { useUsuarios } from '../../hooks/useUsuarios';

const CAMPO = 'w-full p-2.5 border rounded-lg mt-1 focus:ring-2 focus:ring-blue-100 outline-none disabled:bg-slate-100 disabled:text-slate-500';

export default function UsuariosManager() {
    const { usuario: actual } = useAuth();
    const {
        usuarios, showModal, setShowModal,
        formData, setFormData, editingId,
        abrirCrear, abrirEditar, guardarUsuario, cambiarActivo
    } = useUsuarios();
    const cambiar = (campo) => (e) => setFormData({ ...formData, [campo]: e.target.value });

    return (
        <div className="space-y-6">
            {/* HEADER */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-4 rounded-xl border border-slate-100 shadow-sm gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><Users size={20} /></div>
                    <div>
                        <h3 className="font-bold text-slate-800">Usuarios</h3>
                        <p className="text-xs text-slate-500">Quién puede entrar y con qué permisos</p>
                    </div>
                </div>
                <button onClick={abrirCrear} className="w-full sm:w-auto text-sm bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex justify-center items-center gap-2">
                    <Plus size={16} /> Nuevo Usuario
                </button>
            </div>

            {/* LISTA */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
                {usuarios.map(u => (
                    <div key={u.id} className="p-4 flex justify-between items-center gap-3">
                        <div className={`min-w-0 ${u.activo ? '' : 'opacity-50'}`}>
                            <p className="font-bold text-slate-700 truncate">{u.nombre}</p>
                            <p className="text-xs text-slate-500 truncate">
                                {u.usuario} • {u.rol === 'admin' ? 'Administrador' : 'Operador'}{!u.activo && ' • Inactivo'}
                            </p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                            <button onClick={() => abrirEditar(u)} title="Editar" className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"><Pencil size={18} /></button>
                            {u.id !== actual.id && (
                                <button onClick={() => cambiarActivo(u)} title={u.activo ? 'Desactivar' : 'Activar'} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                                    {u.activo ? <UserX size={18} /> : <UserCheck size={18} />}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* MODAL */}
            {showModal && (
                <Modal title={editingId ? 'Editar Usuario' : 'Nuevo Usuario'} onClose={() => setShowModal(false)}>
                    <form onSubmit={guardarUsuario} className="space-y-4">
                        <label className="block text-sm font-semibold text-slate-700">Nombre
                            <input required maxLength={100} className={CAMPO} value={formData.nombre} onChange={cambiar('nombre')} />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">Usuario
                            <input required minLength={3} maxLength={50} disabled={!!editingId} autoComplete="off" autoCapitalize="none" className={CAMPO} value={formData.usuario} onChange={cambiar('usuario')} />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">{editingId ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                            <input type="password" required={!editingId} minLength={8} maxLength={128} autoComplete="new-password" placeholder="Mínimo 8 caracteres" className={CAMPO} value={formData.password} onChange={cambiar('password')} />
                        </label>
                        <label className="block text-sm font-semibold text-slate-700">Rol
                            <select disabled={editingId === actual.id} className={CAMPO} value={formData.rol} onChange={cambiar('rol')}>
                                <option value="operador">Operador</option>
                                <option value="admin">Administrador</option>
                            </select>
                        </label>
                        <button className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700">Guardar</button>
                    </form>
                </Modal>
            )}
        </div>
    );
}
