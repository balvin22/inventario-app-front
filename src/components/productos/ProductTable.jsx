import { contar, presentacion } from '../../lib/unidades';
import Acciones from '../ui/Acciones';
import { EtiquetaCategoria } from '../ui/Categoria';

export default function ProductTable({ productos, onEdit, onEstado }) {
    // Sin permisos de edición no se muestra la columna de acciones
    const conAcciones = Boolean(onEdit && onEstado);

    return (
        <table className="w-full">
            <thead className="hidden sm:table-header-group bg-stone-50 border-b border-stone-200">
                <tr>
                    <th scope="col" className="th">Producto</th>
                    <th scope="col" className="th">Categoría</th>
                    <th scope="col" className="th hidden md:table-cell w-1/2">Descripción</th>
                    {conAcciones && <th scope="col" className="th text-right">Acciones</th>}
                </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
                {productos.map((p) => (
                    <tr key={p.id} className="hover:bg-stone-50">
                        <th scope="row" className="td text-left font-medium">
                            {p.nombre}
                            {(presentacion(p) || p.stock_minimo) && (
                                <span className="block mt-0.5 text-xs font-normal text-stone-500">
                                    {[presentacion(p), p.stock_minimo && `avisa con ${contar(p.stock_minimo, p.unidad)}`].filter(Boolean).join(' · ')}
                                </span>
                            )}
                            <span className="block sm:hidden mt-1.5"><EtiquetaCategoria id={p.categoria} /></span>
                        </th>
                        <td className="td hidden sm:table-cell"><EtiquetaCategoria id={p.categoria} /></td>
                        <td className="td hidden md:table-cell text-stone-600">{p.descripcion || <span className="text-stone-400">Sin descripción</span>}</td>
                        {conAcciones && <td className="td text-right"><Acciones de={p.nombre} onEdit={() => onEdit(p)} 
                            quitar={p.activo ? { texto: 'Desactivar', accion: () => onEstado(p) } : undefined}
                            recuperar={p.activo ? undefined : { texto: 'Reactivar', accion: () => onEstado(p) }} /></td>}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
