/** Productos y periodos usan `activo`; las rutas, `activa`. */
export const estaActivo = (x) => (x.activo ?? x.activa) !== false;
export const nombreConEstado = (x) => (estaActivo(x) ? x.nombre : `${x.nombre} (inactiv${'activa' in x ? 'a' : 'o'})`);

/** Lo que se ofrece al registrar: lo activo y, al corregir, lo que ya tenía el registro. */
export const elegibles = (lista, actual) => lista.filter((x) => estaActivo(x) || x.id === Number(actual));
