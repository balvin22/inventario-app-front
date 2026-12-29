import { usePagina, usePeriodos, useProductosTodos } from '../../api/consultas';
import { formatearFecha, formatearHora, formatearNumero } from '../../lib/formato';
import { MOTIVOS_AJUSTE } from '../../lib/ajustes';
import { contar, textoEmpaque } from '../../lib/unidades';
import { useFiltros } from '../../lib/useFiltros';
import Paginacion from '../ui/Paginacion';
import Panel from '../ui/Panel';
import Seccion from '../ui/Seccion';

const CAMPOS = {
    movimiento: {
        tipo: 'Tipo', cantidad: 'Cantidad', empaques: 'Contado en', producto_id: 'Producto', fecha: 'Fecha', periodo_id: 'Periodo', semana_id: 'Semana',
        destino_tipo: 'Destino', ruta_nombre: 'Ruta', nota_terceros: 'Tercero', ajuste: 'Ajuste por', contado: 'Se contaron', motivo_anulacion: 'Motivo',
    },
    producto: { nombre: 'Nombre', categoria: 'Categoría', descripcion: 'Descripción', unidad: 'Unidad', contenido: 'Contenido', contenido_medida: 'Medida', empaques: 'Empaques', stock_minimo: 'Stock mínimo' },
    periodo: { nombre: 'Nombre', fecha_inicio: 'Primer día', fecha_fin: 'Último día' },
    semana: { numero: 'Número', fecha_inicio: 'Primer día', fecha_fin: 'Último día' },
    ruta: { nombre: 'Nombre', descripcion: 'Descripción' },
};

const ACCIONES = {
    editar: ['Editó', 'Ediciones'], anular: ['Anuló', 'Anulaciones'], restaurar: ['Restauró', 'Restauraciones'],
    desactivar: ['Desactivó', 'Desactivaciones'], reactivar: ['Reactivó', 'Reactivaciones'], eliminar: ['Eliminó', 'Eliminaciones'],
};
const QUITAN = ['anular', 'desactivar', 'eliminar'];

function accionDe({ accion, despues }) {
    // Antes, desactivar una ruta se anotaba como una edición
    if (accion === 'editar' && despues && 'activa' in despues) return despues.activa ? 'reactivar' : 'desactivar';
    return accion;
}

function Detalle({ cambio, nombres }) {
    const { antes, despues } = cambio;
    const texto = (campo, valor) => {
        if (valor === null || valor === undefined || valor === '') return 'vacío';
        if (Array.isArray(valor)) return valor.map((e) => (e.cantidad ? `${contar(e.cantidad, e.nombre)} × ${formatearNumero(e.unidades)}` : textoEmpaque(e))).join(' + ');
        if (typeof valor === 'boolean') return valor ? 'sí' : 'no';
        // Las fechas de los movimientos se guardan en UTC; las de los periodos, como se escribieron
        if (campo === 'fecha') return `${formatearFecha(`${valor}Z`)}, ${formatearHora(`${valor}Z`)}`;
        if (campo.startsWith('fecha_')) return formatearFecha(valor);
        if (campo === 'ajuste') return MOTIVOS_AJUSTE[valor] ?? valor;
        if (nombres[campo]) return nombres[campo].get(valor) ?? `n.º ${valor}`;
        return typeof valor === 'number' ? formatearNumero(valor) : valor;
    };
    const campos = Object.entries(CAMPOS[cambio.entidad]).filter(([campo]) => (despues ? campo in despues : (antes[campo] ?? '') !== ''));

    return (
        <dl className="flex flex-wrap gap-x-5 gap-y-1 mt-1.5 text-sm">
            {campos.map(([campo, etiqueta]) => (
                <div key={campo} className="flex flex-wrap gap-x-1.5 min-w-0">
                    <dt className="text-stone-500">{etiqueta}:</dt>
                    <dd className="wrap-anywhere">
                        {despues && !(campo === 'motivo_anulacion' && despues[campo]) ? <><del className="text-stone-500"><span className="sr-only">antes </span>{texto(campo, antes[campo])}</del> → <ins className="font-medium no-underline"><span className="sr-only">ahora </span>{texto(campo, despues[campo])}</ins></> : texto(campo, (despues ?? antes)[campo])}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

export default function Historial() {
    const { filtros, pagina, cambiar, irAPagina } = useFiltros(['accion']);
    const consulta = usePagina('/historial/', { page: pagina, limit: 25, accion: filtros.accion || undefined });
    const cambios = consulta.data?.data ?? [];
    const { data: productos = [] } = useProductosTodos();
    const { data: periodos = [] } = usePeriodos();
    const nombres = {
        producto_id: new Map(productos.map((p) => [p.id, p.nombre])),
        periodo_id: new Map(periodos.map((p) => [p.id, p.nombre])),
        semana_id: new Map(), // Las semanas se identifican por su número interno
    };

    return (
        <Seccion titulo="Historial" detalle="Quién cambió, anuló o desactivó cada registro y cómo estaba antes.">
            <select aria-label="Acción" value={filtros.accion} onChange={(e) => cambiar({ accion: e.target.value })} className="campo sm:w-56 mb-3">
                <option value="">Todos los cambios</option>
                {Object.entries(ACCIONES).map(([id, [, varias]]) => <option key={id} value={id}>{varias}</option>)}
            </select>
            <Panel consulta={consulta} vacio={cambios.length === 0} titulo="Todavía no hay cambios"
                detalle="Aquí aparecerá cada cambio que se haga a partir de ahora."
                pie={<Paginacion page={pagina} totalPages={consulta.data?.total_pages ?? 0} setPage={irAPagina} loading={consulta.isFetching} />}>
                <ul className="divide-y divide-stone-200">
                    {cambios.map((c) => {
                        const accion = accionDe(c);
                        return (
                            <li key={c.id} className="px-4 py-3">
                                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span className={`px-2 py-0.5 rounded-md text-xs font-medium ${QUITAN.includes(accion) ? 'bg-red-100 text-red-800' : 'bg-marca-100 text-marca-800'}`}>{ACCIONES[accion][0]}</span>
                                    <span className="font-medium wrap-anywhere">{c.titulo}</span>
                                    <span className="text-sm text-stone-600">{c.entidad}</span>
                                </p>
                                <Detalle cambio={c} nombres={nombres} />
                                <p className="mt-1.5 text-xs text-stone-500">{c.usuario_nombre ?? 'Sin autor'} · {formatearFecha(c.fecha)}, {formatearHora(c.fecha)}</p>
                            </li>
                        );
                    })}
                </ul>
            </Panel>
        </Seccion>
    );
}
