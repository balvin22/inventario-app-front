export const ROLES = {
    operador: { nombre: 'Operador', detalle: 'Registra entradas, salidas y despachos. Corrige lo que registró en las últimas 24 horas.' },
    jefe: { nombre: 'Jefe de bodega', detalle: 'Maneja toda la bodega: también edita, anula, ajusta existencias y ve el historial. No gestiona usuarios.' },
    admin: { nombre: 'Administrador', detalle: 'Acceso completo, incluidos los usuarios. Ve los ajustes y anulaciones de los demás.' },
    consulta: { nombre: 'Consulta', detalle: 'Solo mira y descarga el Excel y el acta. No puede cambiar nada.' },
};
export const nombreRol = (rol) => ROLES[rol]?.nombre ?? rol;

/** Lo que muestra la web. Quien decide de verdad es el servidor. */
export const permisosDe = (usuario) => ({
    esAdmin: usuario?.rol === 'admin',
    puedeGestionar: ['admin', 'jefe'].includes(usuario?.rol),
    puedeRegistrar: ['admin', 'jefe', 'operador'].includes(usuario?.rol),
});

const UN_DIA = 24 * 60 * 60 * 1000;
/** El operador solo corrige lo suyo y reciente. Un ajuste no se edita: se anula y se registra otro. */
export function puedeEditarMovimiento(m, usuario) {
    if (m.ajuste || m.anulado_en) return false;
    if (permisosDe(usuario).puedeGestionar) return true;
    return usuario?.rol === 'operador' && m.usuario_id === usuario.id && Boolean(m.registrado_en) && Date.now() - new Date(m.registrado_en) < UN_DIA;
}
