/** Opciones excluyentes a la vista. opciones: [{ valor, texto, icono? }] */
export default function Segmentos({ etiqueta, nombre, valor, onChange, opciones }) {
    return (
        <fieldset className="flex p-1 rounded-lg bg-stone-200/70">
            <legend className="sr-only">{etiqueta}</legend>
            {opciones.map(({ valor: v, texto, icono: Icono }) => (
                <label key={v} className="flex-1 flex items-center justify-center gap-2 min-h-9 px-2 sm:px-4 rounded-md text-sm font-medium text-stone-600 cursor-pointer whitespace-nowrap transition-colors hover:text-stone-900 has-checked:bg-white has-checked:text-marca-800 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-marca-500">
                    <input type="radio" name={nombre} value={v} checked={valor === v} onChange={() => onChange(v)} className="sr-only" />
                    {Icono && <Icono size={16} aria-hidden="true" className={opciones.length > 3 ? 'hidden sm:block' : ''} />}
                    {texto}
                </label>
            ))}
        </fieldset>
    );
}
