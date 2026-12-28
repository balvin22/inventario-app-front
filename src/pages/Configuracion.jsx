import { Calendar, History, Truck, Users } from 'lucide-react';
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
    { valor: 'usuarios', texto: 'Usuarios', icono: Users },
    { valor: 'historial', texto: 'Historial', icono: History },
];
const CONTENIDO = { rutas: RutasManager, usuarios: UsuariosManager, historial: Historial };

export default function Configuracion() {
    const { filtros: { seccion }, cambiar } = useFiltros(['seccion']);
    const Contenido = CONTENIDO[seccion] ?? PeriodosManager;

    return (
        <div className="space-y-6">
            <Cabecera titulo="Configuración" detalle="Periodos, rutas, personas con acceso e historial de cambios." />
            <div className="sm:w-fit"><Segmentos etiqueta="Sección" nombre="seccion" valor={CONTENIDO[seccion] ? seccion : ''} onChange={(valor) => cambiar({ seccion: valor, accion: '' })} opciones={SECCIONES} /></div>
            <Contenido />
        </div>
    );
}
