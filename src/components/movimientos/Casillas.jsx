import { claveEmpaque, claveSueltas, etiquetaEmpaque, etiquetaSueltas } from '../../lib/unidades';

/**
 * Una casilla por cada empaque del producto y otra para las unidades. Se rellenan unas, otras o ambas, y se suman.
 * Con una sola casilla el navegador ya exige un valor mayor que cero; con varias lo comprueba errorCasillas.
 * valores: { claveEmpaque | claveSueltas: texto }
 */
export default function Casillas({ producto, empaques, valores, onCambio, onKeyDown, obligatoria, compacta, admiteCero }) {
    const combinadas = empaques.some((e) => Number(valores[claveEmpaque(e)]) > 0);
    const casillas = [
        ...empaques.map((e) => ({ clave: claveEmpaque(e), etiqueta: etiquetaEmpaque(e), paso: 1 })),
        { clave: claveSueltas, etiqueta: etiquetaSueltas(producto, empaques.length > 0, combinadas), paso: 0.01 },
    ];
    const nombreCompleto = (etiqueta) => (compacta ? `${producto.nombre}: ${etiqueta}` : etiqueta);

    return casillas.map(({ clave, etiqueta, paso }) => (
        <label key={clave} className="block min-w-0">
            {(!compacta || empaques.length > 0) && <span className={compacta ? 'block mb-1 text-xs text-stone-600 truncate' : 'block mb-1.5 text-sm font-medium text-stone-700'} aria-hidden={compacta}>{etiqueta}</span>}
            <input type="number" inputMode={paso === 1 ? 'numeric' : 'decimal'} step={paso} min={empaques.length || admiteCero ? 0 : paso} placeholder="0" data-cantidad required={obligatoria && !empaques.length}
                aria-label={nombreCompleto(etiqueta)} value={valores[clave] ?? ''} onChange={(e) => onCambio(clave, e.target.value)}
                onKeyDown={onKeyDown} onWheel={(e) => e.currentTarget.blur()} className={`campo tabular-nums ${compacta ? 'text-right' : ''}`} />
        </label>
    ));
}
