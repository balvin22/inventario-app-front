const numero = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 });
const fechaCorta = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
const hora = new Intl.DateTimeFormat('es-CO', { hour: 'numeric', minute: '2-digit' });

// Los totales suman decimales: sin redondear aparecerían valores como 0,30000000000000004
export const formatearNumero = (valor) => numero.format(Math.abs(valor) < 0.005 ? 0 : valor).replace('-', '−');
export const conSigno = (valor) => `${valor > 0 ? '+' : ''}${formatearNumero(valor)}`;
export const formatearFecha = (valor) => fechaCorta.format(new Date(valor)).replaceAll(' de ', ' '); // 5 ene 2026
export const formatearHora = (valor) => hora.format(new Date(valor));

/** Convierte una fecha a hora local en el formato de datetime-local (YYYY-MM-DDTHH:mm). */
export const aFechaLocalInput = (valor) => {
    const fecha = new Date(valor);
    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
    return fecha.toISOString().slice(0, 16);
};

/** Folio con la fecha y la hora, para que no se repita: INV-20261228-153012. */
export const nuevoFolio = (ahora = new Date()) => {
    const local = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000);
    return `INV-${local.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')}`;
};

/**
 * Identifica un registro desde que se empieza a escribir. Si se corta la conexión y se vuelve a enviar,
 * el servidor lo reconoce y no lo guarda dos veces.
 */
export const nuevoEnvio = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('');

export const plural = (cantidad, singular, varios) => `${formatearNumero(cantidad)} ${cantidad === 1 ? singular : varios}`;

/** Mensaje del servidor si es legible; si no, el indicado. */
export const mensajeError = (error, porDefecto) => {
    if (!error?.response) return 'No hay conexión con el servidor. Inténtalo de nuevo.';
    const detail = error.response.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail[0]?.msg?.startsWith('Value error, ')) return detail[0].msg.replace('Value error, ', '');
    return porDefecto;
};

export const descargarArchivo = (contenido, nombre) => {
    const url = URL.createObjectURL(contenido);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombre;
    enlace.click();
    // Safari necesita que la dirección siga viva un momento
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
