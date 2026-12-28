import { useState } from 'react';
import { Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
    const { iniciarSesion } = useAuth();
    const [formData, setFormData] = useState({ usuario: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await iniciarSesion(formData.usuario, formData.password);
        } catch (err) {
            const detail = err.response?.data?.detail;
            setError(typeof detail === 'string' ? detail : 'No se pudo iniciar sesión. Revisa tu conexión.');
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-5">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Inventario<span className="text-blue-600">App</span></h1>
                    <p className="text-sm text-slate-500 mt-1">Inicia sesión para continuar.</p>
                </div>
                <div>
                    <label htmlFor="usuario" className="block text-sm font-semibold text-slate-700 mb-1">Usuario</label>
                    <input id="usuario" required autoFocus autoComplete="username" autoCapitalize="none"
                        className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-100 outline-none"
                        value={formData.usuario} onChange={e => setFormData({ ...formData, usuario: e.target.value })} />
                </div>
                <div>
                    <label htmlFor="password" className="block text-sm font-semibold text-slate-700 mb-1">Contraseña</label>
                    <input id="password" type="password" required autoComplete="current-password"
                        className="w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-100 outline-none"
                        value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} />
                </div>
                {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>}
                <button disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold flex justify-center items-center gap-2 transition-colors disabled:opacity-70">
                    {loading ? <Loader2 size={20} className="animate-spin" /> : <LogIn size={20} />} Entrar
                </button>
            </form>
        </div>
    );
}
