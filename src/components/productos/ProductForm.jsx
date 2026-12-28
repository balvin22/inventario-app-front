import { useState } from 'react';
import api from '../../api/axios';
import { useAccion } from '../../api/consultas';
import { CATEGORIAS } from '../../lib/categorias';
import BotonGuardar from '../ui/BotonGuardar';
import Campo from '../ui/Campo';
import { enEmpaques, enPlural } from '../../lib/unidades';
import Presentacion from './Presentacion';

export default function ProductForm({ producto, onClose }) {
    const [datos, setDatos] = useState({
        nombre: producto.nombre ?? '', categoria: producto.categoria ?? 'grano', descripcion: producto.descripcion ?? '',
        unidad: producto.unidad ?? '', stock_minimo: producto.stock_minimo ?? '',
        contenido: producto.contenido ?? '', contenido_medida: producto.contenido_medida ?? '', empaques: producto.empaques ?? [],
    });
    const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });
    const equivale = enEmpaques(Number(datos.stock_minimo), datos.empaques.filter((e) => Number(e.unidades) > 0).map((e) => ({ ...e, unidades: Number(e.unidades) })));
    const guardado = useAccion(
        () => {
            const cuerpo = {
                ...datos,
                // Si no tenía descripción sigue sin tenerla, en lugar de guardar un texto vacío
                descripcion: datos.descripcion === '' && producto.descripcion == null ? null : datos.descripcion,
                stock_minimo: datos.stock_minimo === '' ? null : Number(datos.stock_minimo),
                contenido: datos.contenido === '' ? null : Number(datos.contenido),
                contenido_medida: datos.contenido === '' ? null : datos.contenido_medida,
                empaques: datos.empaques.map((e) => ({ nombre: e.nombre, unidades: Number(e.unidades) })),
            };
            return producto.id ? api.put(`/productos/${producto.id}`, cuerpo) : api.post('/productos/', cuerpo);
        },
        { exito: producto.id ? 'Producto actualizado' : 'Producto creado', error: 'No se pudo guardar el producto', alTerminar: onClose }
    );

    return (
        <form onSubmit={(e) => { e.preventDefault(); guardado.mutate(); }} className="space-y-5">
            <Campo etiqueta="Nombre"><input required name="nombre" value={datos.nombre} onChange={cambiar} placeholder="Ej.: Jabón líquido" className="campo" data-inicial /></Campo>
            <fieldset>
                <legend className="mb-1.5 text-sm font-medium text-stone-700">Categoría</legend>
                <div className="grid grid-cols-3 gap-2">
                    {Object.entries(CATEGORIAS).map(([id, { nombre, icono: Icono }]) => (
                        <label key={id} className="flex flex-col items-center gap-2 py-3 rounded-lg border border-stone-300 text-sm font-medium text-stone-600 cursor-pointer transition-colors hover:bg-stone-50 has-checked:border-marca-600 has-checked:bg-marca-50 has-checked:text-marca-800 has-checked:ring-1 has-checked:ring-marca-600 has-focus-visible:outline-2 has-focus-visible:outline-marca-500">
                            <input type="radio" name="categoria" value={id} checked={datos.categoria === id} onChange={cambiar} className="sr-only" />
                            <Icono size={22} aria-hidden="true" /> {nombre}
                        </label>
                    ))}
                </div>
            </fieldset>
            <Campo etiqueta="Descripción" opcional><textarea name="descripcion" rows={3} value={datos.descripcion} onChange={cambiar} className="campo resize-none" /></Campo>
            <Presentacion datos={datos} cambiar={(cambios) => setDatos((previos) => ({ ...previos, ...cambios }))} />
            <div>
                <Campo etiqueta={`Avisar cuando queden (${enPlural(datos.unidad || 'unidad')})`} opcional>
                    <input type="number" name="stock_minimo" inputMode="decimal" step="0.01" min="0.01" value={datos.stock_minimo} onChange={cambiar} onWheel={(e) => e.currentTarget.blur()} placeholder="Ej.: 50" className="campo" />
                </Campo>
                <p className="mt-1.5 text-sm text-stone-600">Al llegar a esa cantidad{equivale && ` (${equivale})`}, aparecerá en Stock como «Por agotarse».</p>
            </div>
            <BotonGuardar guardando={guardado.isPending}>{producto.id ? 'Guardar cambios' : 'Crear producto'}</BotonGuardar>
        </form>
    );
}
