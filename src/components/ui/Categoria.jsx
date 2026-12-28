import { datosCategoria } from '../../lib/categorias';

export function IconoCategoria({ id }) {
    const { icono: Icono, color, nombre } = datosCategoria(id);
    return <span title={nombre} className={`inline-flex items-center justify-center size-8 shrink-0 rounded-lg ${color}`}><Icono size={16} aria-hidden="true" /></span>;
}

export function EtiquetaCategoria({ id }) {
    const { icono: Icono, color, nombre } = datosCategoria(id);
    return <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${color}`}><Icono size={14} aria-hidden="true" />{nombre}</span>;
}
