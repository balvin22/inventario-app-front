import { formatearNumero } from './formato';

// Singular y plural: se eligen de una lista para que todos los productos se escriban igual
export const UNIDADES = {
    unidad: 'unidades', bolsa: 'bolsas', libra: 'libras', kilo: 'kilos', paquete: 'paquetes', botella: 'botellas', frasco: 'frascos',
    tarro: 'tarros', lata: 'latas', taco: 'tacos', barra: 'barras', sobre: 'sobres', rollo: 'rollos', litro: 'litros', 'galón': 'galones', garrafa: 'garrafas',
};
export const EMPAQUES = {
    caja: 'cajas', paca: 'pacas', arroba: 'arrobas', bulto: 'bultos', paquete: 'paquetes', bolsa: 'bolsas', canasta: 'canastas', docena: 'docenas',
};
export const MEDIDAS = { g: 'g', kg: 'kg', lb: 'lb (500 g)', ml: 'ml', L: 'L', m: 'm' };

const PLURALES = { ...UNIDADES, ...EMPAQUES };
export const enPlural = (nombre) => PLURALES[nombre] ?? nombre;
/** contar(3, 'caja') → «3 cajas». Sin unidad definida se cuenta en unidades. */
export const contar = (n, nombre) => `${formatearNumero(n)} ${n === 1 ? nombre || 'unidad' : enPlural(nombre || 'unidad')}`;

export const claveEmpaque = (e) => `${e.nombre}|${e.unidades}`;
export const textoEmpaque = (e) => `${e.nombre} × ${formatearNumero(e.unidades)}`;
// Los decimales de JavaScript no son exactos (0,1 × 3); se guarda como mucho con 4
export const redondear = (n) => Math.round(n * 10_000) / 10_000;

/** Peso, volumen o largo total: 24 unidades de 500 g → «12 kg». */
export function medidaTotal(n, { contenido, contenido_medida: medida }) {
    if (!contenido) return '';
    const total = n * contenido;
    if (medida === 'lb') return `${formatearNumero(total / 2)} kg`; // La libra comercial es de 500 g
    if (total >= 1000 && medida === 'g') return `${formatearNumero(total / 1000)} kg`;
    if (total >= 1000 && medida === 'ml') return `${formatearNumero(total / 1000)} L`;
    return `${formatearNumero(total)} ${medida}`;
}

/** Lo contado, por partes: «10 cajas × 24 + 5 cajas × 12 + 3 bolsas». */
export function detalleConteo(total, contados, unidad) {
    const sueltas = redondear(total - (contados ?? []).reduce((suma, e) => suma + e.cantidad * e.unidades, 0));
    return [
        ...(contados ?? []).map((e) => `${contar(e.cantidad, e.nombre)} × ${formatearNumero(e.unidades)}`),
        ...(sueltas > 0 ? [unidad ? contar(sueltas, unidad) : formatearNumero(sueltas)] : []),
    ].join(' + ');
}

/** Un total expresado en el empaque habitual (el primero): 245 → «10 cajas × 24 + 5 bolsas». */
export function enEmpaques(total, empaques, unidad) {
    const e = empaques?.[0];
    if (!e || total < e.unidades) return '';
    return detalleConteo(total, [{ ...e, cantidad: Math.floor(redondear(total / e.unidades)) }], unidad);
}

/** El desglose de un total: como se contó o, si se escribió todo en unidades, a cuántos empaques equivale. */
export const desglose = (total, contados, { empaques, unidad }) => (contados ? detalleConteo(total, contados, unidad) : enEmpaques(total, empaques, unidad));

/** Un saldo dicho en empaques y en peso o volumen. En negativo, lo que hace falta: ['Faltan 3 cajas × 24 + 5 bolsas', '38,5 kg']. */
export function equivalencias(saldo, producto) {
    const total = redondear(Math.abs(saldo));
    if (!(total > 0.0001)) return [];
    const falta = saldo < 0;
    // Si no llega a un empaque, lo que falta se dice en unidades
    const enUnidades = falta && (producto.unidad || producto.empaques) ? contar(total, producto.unidad) : '';
    const partes = [enEmpaques(total, producto.empaques, producto.unidad) || enUnidades, medidaTotal(total, producto)].filter(Boolean);
    if (falta && partes.length) partes[0] = `${partes[0].startsWith('1 ') ? 'Falta' : 'Faltan'} ${partes[0]}`;
    return partes;
}

// --- Casillas de cantidad: una por empaque y otra para las sueltas ---
export const claveSueltas = 'sueltas';
const capital = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
export const etiquetaEmpaque = (e) => `${capital(enPlural(e.nombre))} × ${formatearNumero(e.unidades)}`;
// Son «sueltas» solo si acompañan a algún empaque: también se puede escribir el total en unidades
export function etiquetaSueltas(producto, hayEmpaques, combinadas) {
    const unidad = producto?.unidad || (hayEmpaques ? 'unidad' : '');
    if (!unidad) return 'Cantidad';
    if (!hayEmpaques) return `Cantidad (${enPlural(unidad)})`;
    if (!combinadas) return capital(enPlural(unidad));
    // «Libras sueltas», «Paquetes sueltos»
    return `${capital(enPlural(unidad))} ${/(o|e|ón)$/.test(unidad) ? 'sueltos' : 'sueltas'}`;
}

/** Suma lo escrito en las casillas. Devuelve lo que se envía al servidor: { cantidad, empaques }. */
export function sumarCasillas(empaques, valores) {
    const contados = empaques.map((e) => ({ nombre: e.nombre, unidades: e.unidades, cantidad: Number(valores[claveEmpaque(e)] || 0) })).filter((e) => e.cantidad !== 0);
    const cantidad = redondear(contados.reduce((suma, e) => suma + e.cantidad * e.unidades, Number(valores[claveSueltas] || 0)));
    return { cantidad, empaques: contados.length ? contados : null };
}
export const hayEscrito = (valores) => Object.values(valores ?? {}).some((v) => v !== '');
/** Motivo por el que lo escrito no se puede registrar, o ''. En un conteo sí puede no haber nada. */
export function errorCasillas(empaques, valores, admiteCero = false) {
    const { cantidad, empaques: contados } = sumarCasillas(empaques, valores);
    if (contados?.some((e) => !Number.isInteger(e.cantidad) || e.cantidad < 0)) return 'Los empaques se cuentan enteros. Lo que sobre, escríbelo como unidades sueltas';
    if (admiteCero && cantidad === 0 && hayEscrito(valores)) return '';
    if (Number(valores[claveSueltas] || 0) < 0 || !(cantidad > 0)) return 'La cantidad debe ser mayor que cero';
    return '';
}
/** Casillas de un movimiento ya registrado. */
export function casillasDe({ cantidad, empaques }) {
    const sueltas = redondear(cantidad - (empaques ?? []).reduce((suma, e) => suma + e.cantidad * e.unidades, 0));
    return { ...Object.fromEntries((empaques ?? []).map((e) => [claveEmpaque(e), e.cantidad])), ...(sueltas > 0 && { [claveSueltas]: sueltas }) };
}

/** Resumen de un producto: «bolsa de 500 g · caja × 24 · caja × 12». */
export const presentacion = (p) => [
    p.unidad || p.contenido ? `${p.unidad || 'unidad'}${p.contenido ? ` de ${formatearNumero(p.contenido)} ${p.contenido_medida}` : ''}` : '',
    ...(p.empaques ?? []).map(textoEmpaque),
].filter(Boolean).join(' · ');

const MEDIDA_ESCRITA = { g: 'g', gr: 'g', grs: 'g', gramos: 'g', kg: 'kg', kilos: 'kg', cc: 'ml', ml: 'ml', lt: 'L', litros: 'L' };

/**
 * Lee la presentación de una descripción como «LECHE POR 380 GR, CAJAS POR 30 UN».
 * Es solo una propuesta: quien edita el producto decide si la usa.
 */
export function leerDescripcion(descripcion) {
    const texto = (descripcion ?? '').toLowerCase().replace(/\([^)]*\)/g, ' '); // «(12.5 kilos)» repite el total del empaque
    const [, contenido, medida] = texto.match(/(\d+(?:[.,]\d+)?)\s*(gramos|grs?|g|kilos|kg|cc|ml|litros|lt)\b/) ?? [];
    const empaques = [...texto.matchAll(/\b(caja|paca|arroba|bulto|paquete|canasta)s?\s+(?:por|x|de)\s+(\d+)(?!\d*\s*(?:gr?|kg|kilos|cc|ml)\b)/g)]
        .map(([, nombre, unidades]) => ({ nombre, unidades: Number(unidades) }));
    // «cajas por 72 tacos»: también dice en qué se cuenta
    const contadas = [...texto.matchAll(/\b(?:por|x|de)\s+\d+\s+([a-zó]+)/g)].map(([, palabra]) => palabra);
    const unidad = Object.keys(UNIDADES).find((u) => contadas.includes(UNIDADES[u]));
    const propuesta = {
        ...(unidad && empaques.length && { unidad }),
        ...(contenido && { contenido: Number(contenido.replace(',', '.')), contenido_medida: MEDIDA_ESCRITA[medida] }),
        ...(empaques.length && { empaques }),
    };
    return Object.keys(propuesta).length ? propuesta : null;
}
