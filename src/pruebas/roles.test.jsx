import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Configuracion from '../pages/Configuracion';
import Dashboard from '../pages/Dashboard';
import Movimientos from '../pages/Movimientos';
import { AuthContext } from '../context/AuthContext';
import { permisosDe, puedeEditarMovimiento } from '../lib/roles';
import { dibujar, simularServidor } from './servidorFalso';

const hace = (horas) => new Date(Date.now() - horas * 3_600_000).toISOString();
const base = { fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 40 };
const MOVIMIENTOS = [
    { ...base, id: 1, tipo: 'entrada', usuario_id: 5, registrado_en: hace(1) },
    { ...base, id: 2, tipo: 'entrada', usuario_id: 5, registrado_en: hace(25) },
    { ...base, id: 3, tipo: 'salida', ruta_nombre: 'Norte', usuario_id: 9, registrado_en: hace(1) },
];
const RUTAS = {
    'GET /productos/': { data: [{ id: 1, nombre: 'Arroz', categoria: 'grano' }] },
    'GET /periodos/': [{ id: 1, nombre: 'Enero', fecha_inicio: '2026-01-01T00:00:00', fecha_fin: '2026-01-31T00:00:00' }],
    'GET /rutas/': [],
    'GET /movimientos/': { data: MOVIMIENTOS, total: 3, total_pages: 1 },
    'GET /productos/1/stock': { stock_actual: 30 },
    'DELETE /movimientos/1': {},
    'GET /historial/resumen': [{ nombre: 'Rosa', ajustes: 3, eliminaciones: 1 }, { nombre: 'Luis', ajustes: 0, eliminaciones: 2 }],
    'GET /reportes/dashboard/matrix/global': { headers: [], data: [], pagination: { total: 0, total_pages: 0 } },
};
const abrir = (Pagina, rol, ruta) => {
    const usuario = { id: 5, rol, nombre: 'Yo' };
    const peticiones = simularServidor(RUTAS);
    dibujar(<AuthContext.Provider value={{ usuario, ...permisosDe(usuario) }}><Pagina /></AuthContext.Provider>, ruta);
    return peticiones;
};

describe('movimientos según el rol', () => {
    it.each([['jefe', 3, 3, 3], ['operador', 1, 0, 2], ['consulta', 0, 0, 0]])('%s', async (rol, editar, eliminar, botones) => {
        abrir(Movimientos, rol);
        await screen.findAllByRole('rowheader', { name: 'Arroz' });
        expect(screen.queryAllByTitle('Editar')).toHaveLength(editar);
        expect(screen.queryAllByTitle('Eliminar')).toHaveLength(eliminar);
        expect([screen.queryByRole('link', { name: 'Despacho' }), ...['Ajustar por conteo', 'Registrar movimiento'].map((name) => screen.queryByRole('button', { name }))].filter(Boolean)).toHaveLength(botones);
    });

    it('un ajuste no se edita, y lo antiguo sin hora solo lo corrige la jefatura', () => {
        expect(puedeEditarMovimiento({ ajuste: 'conteo' }, { id: 1, rol: 'admin' })).toBe(false);
        expect(puedeEditarMovimiento({ usuario_id: 1, registrado_en: null }, { id: 1, rol: 'operador' })).toBe(false);
        expect(puedeEditarMovimiento({ usuario_id: null, registrado_en: null }, { id: 1, rol: 'jefe' })).toBe(true);
    });

    it('al eliminar avisa de cómo quedan las existencias y pide confirmarlo', async () => {
        const peticiones = abrir(Movimientos, 'jefe');
        await userEvent.click((await screen.findAllByTitle('Eliminar'))[0]);
        const ventana = within(await screen.findByRole('dialog'));
        expect(ventana.getByText('Las existencias de «Arroz» pasarán de 30 a −10: quedarán en negativo.')).toBeInTheDocument();
        expect(ventana.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
        await userEvent.click(ventana.getByRole('checkbox'));
        await userEvent.click(ventana.getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(peticiones.some((p) => p.clave === 'DELETE /movimientos/1')).toBe(true));
    });
});

describe('aviso de actividad', () => {
    it('el administrador ve quién ajustó o eliminó', async () => {
        abrir(Dashboard, 'admin');
        const aviso = await screen.findByRole('region', { name: 'Actividad para revisar' });
        expect(within(aviso).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Rosa: 3 ajustes y 1 eliminación', 'Luis: 2 eliminaciones']);
    });

    it('los demás ni lo ven ni lo consultan', async () => {
        const peticiones = abrir(Dashboard, 'jefe');
        await screen.findByText('Todavía no hay productos');
        expect(peticiones.some((p) => p.clave === 'GET /historial/resumen')).toBe(false);
    });
});

it('el jefe de bodega configura todo menos los usuarios, aunque escriba la dirección', async () => {
    const peticiones = abrir(Configuracion, 'jefe', '/?seccion=usuarios');
    expect(await screen.findByText('Enero')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Historial' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Usuarios' })).not.toBeInTheDocument();
    expect(peticiones.some((p) => p.clave === 'GET /usuarios/')).toBe(false);
});
