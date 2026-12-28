import { useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Paginacion({ page, totalPages, setPage, loading }) {
    // Al borrar la última fila de la última página, esa página deja de existir
    const sobrepasada = !loading && totalPages > 0 && page > totalPages;
    useEffect(() => {
        if (sobrepasada) setPage(totalPages);
    });

    return (
        <nav aria-label="Paginación" className="flex items-center justify-between gap-4 px-4 py-3 border-t border-stone-200 text-sm text-stone-600">
            <span>Página <b className="font-semibold text-stone-900">{page}</b> de <b className="font-semibold text-stone-900">{Math.max(1, totalPages)}</b></span>
            <div className="flex gap-2">
                <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} className="btn btn-claro px-3" aria-label="Anterior">
                    <ChevronLeft size={16} /> <span className="hidden sm:inline">Anterior</span>
                </button>
                <button type="button" onClick={() => setPage(page + 1)} disabled={page >= totalPages} className="btn btn-claro px-3" aria-label="Siguiente">
                    <span className="hidden sm:inline">Siguiente</span> <ChevronRight size={16} />
                </button>
            </div>
        </nav>
    );
}
