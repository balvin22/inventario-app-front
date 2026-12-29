import { Calendar, History, Truck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFiltros } from '../lib/useFiltros';
import Historial from '../components/configuracion/Historial';
import PeriodosManager from '../components/configuracion/PeriodosManager';
import RutasManager from '../components/configuracion/RutasManager';
import UsuariosManager from '../components/configuracion/UsuariosManager';
import Cabecera from '../components/ui/Cabecera';
import Segmentos from '../components/ui/Segmentos';

const SECCIONES = [
    { valor: '', texto: 'Periodos', icono: Calendar },
    { valor: 'rutas', texto: 'Rutas', icono: Truck },
    { valor: 'usuarios', texto: 'Usuarios', icono: Users, soloAdmin: true },
    { valor: 'historial', texto: 'Historial', icono: History },
];
const CONTENIDO = { rutas: RutasManager, usuarios: UsuariosManager, historial: Historial };

export default function Configuracion() {
    const { filtros: { seccion }, cambiar } = useFiltros(['seccion']);
    const { esAdmin } = useAuth();
    const secciones = SECCIONES.filter((s) => esAdmin || !s.soloAdmin);
    const actual = secciones.some((s) => s.valor === seccion) ? seccion : '';
    const Contenido = CONTENIDO[actual] ?? PeriodosManager;

    return (
        <div className="space-y-6">
            <Cabecera titulo="Configuración" detalle={esAdmin ? 'Periodos, rutas, personas con acceso e historial de cambios.' : 'Periodos, rutas e historial de cambios.'} />
            <div className="sm:w-fit"><Segmentos etiqueta="Sección" nombre="seccion" valor={actual} onChange={(valor) => cambiar({ seccion: valor, accion: '' })} opciones={secciones} /></div>
            <Contenido />
        </div>
    );
}
