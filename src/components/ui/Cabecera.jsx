export default function Cabecera({ titulo, detalle, children }) {
    return (
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{titulo}</h1>
                <p className="mt-1 text-stone-600">{detalle}</p>
            </div>
            {children && <div className="flex flex-wrap sm:justify-end gap-3 *:grow sm:*:grow-0">{children}</div>}
        </header>
    );
}
