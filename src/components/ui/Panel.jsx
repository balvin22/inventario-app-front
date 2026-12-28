import { AlertTriangle, PackageOpen } from 'lucide-react';

function Mensaje({ icono: Icono, titulo, detalle, children }) {
    return (
        <div className="flex flex-col items-center px-6 py-16 text-center">
            <Icono size={36} strokeWidth={1.5} className="mb-3 text-stone-400" aria-hidden="true" />
            <p className="font-semibold">{titulo}</p>
            {detalle && <p className="mt-1 text-sm text-stone-600">{detalle}</p>}
            {children && <div className="mt-5">{children}</div>}
        </div>
    );
}

/** Contenedor de listados: resuelve la carga, el error y el vacío siempre igual. */
export default function Panel({ consulta, vacio, titulo, detalle, accion, pie, children }) {
    let contenido = children;
    if (consulta.isPending) {
        contenido = (
            <div role="status" aria-label="Cargando" className="p-4 space-y-3">
                {[90, 75, 85, 65, 80, 70].map((ancho) => (
                    <div key={ancho} className="h-10 rounded-lg bg-stone-100 animate-pulse" style={{ width: `${ancho}%` }} />
                ))}
            </div>
        );
    } else if (consulta.isError && !consulta.data) {
        contenido = (
            <Mensaje icono={AlertTriangle} titulo="No se pudieron cargar los datos" detalle="Revisa tu conexión e inténtalo de nuevo.">
                <button type="button" className="btn btn-claro" onClick={() => consulta.refetch()}>Reintentar</button>
            </Mensaje>
        );
    } else if (vacio) {
        contenido = <Mensaje icono={PackageOpen} titulo={titulo} detalle={detalle}>{accion}</Mensaje>;
    }

    return (
        <section className="tarjeta relative overflow-hidden" aria-busy={consulta.isFetching}>
            {consulta.isFetching && !consulta.isPending && (
                <div className="absolute inset-x-0 top-0 z-30 h-0.5 overflow-hidden bg-marca-100"><div className="h-full w-1/4 bg-marca-500 animate-avance" /></div>
            )}
            <div className={consulta.isPlaceholderData ? 'opacity-60 transition-opacity' : ''}>{contenido}</div>
            {pie}
        </section>
    );
}
