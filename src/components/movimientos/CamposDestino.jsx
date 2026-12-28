import { Truck, User } from 'lucide-react';
import { useRutas } from '../../api/consultas';
import Campo from '../ui/Campo';
import Segmentos from '../ui/Segmentos';

const DESTINOS = [{ valor: 'ruta', texto: 'Ruta', icono: Truck }, { valor: 'tercero', texto: 'Tercero', icono: User }];

/** Destino de una salida. datos: { destino_tipo, ruta_nombre, nota_terceros } */
export default function CamposDestino({ datos, cambiar }) {
    const { data: rutas = [] } = useRutas();
    // La ruta de un movimiento antiguo puede haberse eliminado del catálogo
    const nombres = rutas.map((r) => r.nombre);
    if (datos.ruta_nombre && !nombres.includes(datos.ruta_nombre)) nombres.push(datos.ruta_nombre);

    return (
        <div className="space-y-4">
            <Segmentos etiqueta="Destino" nombre="destino_tipo" valor={datos.destino_tipo} onChange={(destino_tipo) => cambiar({ destino_tipo })} opciones={DESTINOS} />
            {datos.destino_tipo === 'ruta' ? (
                <Campo etiqueta="Ruta de destino">
                    <select name="ruta_nombre" required value={datos.ruta_nombre} onChange={(e) => cambiar({ ruta_nombre: e.target.value })} className="campo">
                        <option value="">Seleccionar…</option>
                        {nombres.map((nombre) => <option key={nombre} value={nombre}>{nombre}</option>)}
                    </select>
                </Campo>
            ) : (
                <Campo etiqueta="Quién lo recibe o motivo">
                    <textarea name="nota_terceros" required rows={2} value={datos.nota_terceros} onChange={(e) => cambiar({ nota_terceros: e.target.value })} className="campo resize-none" />
                </Campo>
            )}
        </div>
    );
}
