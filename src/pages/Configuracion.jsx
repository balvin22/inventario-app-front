import { Calendar, Truck, Users } from 'lucide-react';
import { useFiltros } from '../lib/useFiltros';
import PeriodosManager from '../components/configuracion/PeriodosManager';
import RutasManager from '../components/configuracion/RutasManager';
import UsuariosManager from '../components/configuracion/UsuariosManager';
import Cabecera from '../components/ui/Cabecera';
import Segmentos from '../components/ui/Segmentos';

const SECCIONES = [
    { valor: '', texto: 'Periodos', icono: Calendar },
    { valor: 'rutas', texto: 'Rutas', icono: Truck },
    { valor: 'usuarios', texto: 'Usuarios', icono: Users },
];
const CONTENIDO = { rutas: RutasManager, usuarios: UsuariosManager };

export default function Configuracion() {
    const { filtros: { seccion }, cambiar } = useFiltros(['seccion']);
    const Contenido = CONTENIDO[seccion] ?? PeriodosManager;

    return (
        <div className="space-y-6">
            <Cabecera titulo="Configuración" detalle="Periodos, rutas y personas con acceso." />
            <div className="sm:w-fit"><Segmentos etiqueta="Sección" nombre="seccion" valor={CONTENIDO[seccion] ? seccion : ''} onChange={(valor) => cambiar({ seccion: valor })} opciones={SECCIONES} /></div>
            <Contenido />
        </div>
    );
}
