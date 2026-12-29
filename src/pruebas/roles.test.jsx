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
    { ...base, id: 4, tipo: 'entrada', cantidad: 5, usuario_id: 5, registrado_en: hace(1), anulado_en: hace(0), anulado_por_nombre: 'Rosa', motivo_anulacion: 'Repetido' },
];
const RUTAS = {
    'GET /productos/': { data: [{ id: 1, nombre: 'Arroz', categoria: 'grano' }] },
    'GET /periodos/': [{ id: 1, nombre: 'Enero', fecha_inicio: '2026-01-01T00:00:00', fecha_fin: '2026-01-31T00:00:00' }],
    'GET /rutas/': [],
    'GET /movimientos/': { data: MOVIMIENTOS, total: 3, total_pages: 1 },
    'GET /productos/1/stock': { stock_actual: 30 },
    'POST /movimientos/1/anular': {}, 'POST /movimientos/4/restaurar': {},
    'GET /historial/resumen': [{ nombre: 'Rosa', ajustes: 3, anulaciones: 1, desactivaciones: 0 }, { nombre: 'Luis', ajustes: 0, anulaciones: 2, desactivaciones: 1 }],
    'GET /reportes/dashboard/matrix/global': { headers: [], data: [], pagination: { total: 0, total_pages: 0 } },
};
const abrir = (Pagina, rol, ruta) => {
    const usuario = { id: 5, rol, nombre: 'Yo' };
    const peticiones = simularServidor(RUTAS);
    dibujar(<AuthContext.Provider value={{ usuario, ...permisosDe(usuario) }}><Pagina /></AuthContext.Provider>, ruta);
    return peticiones;
};

describe('movimientos según el rol', () => {
    it.each([['jefe', 3, 3, 3], ['operador', 1, 0, 2], ['consulta', 0, 0, 0]])('%s', async (rol, editar, anular, botones) => {
        abrir(Movimientos, rol);
        await screen.findAllByRole('rowheader', { name: 'Arroz' });
        expect(screen.queryAllByTitle('Editar')).toHaveLength(editar);
        expect(screen.queryAllByTitle('Anular')).toHaveLength(anular);
        expect(screen.queryAllByTitle('Restaurar')).toHaveLength(anular ? 1 : 0);
        expect(screen.getByText(/Anuló: Rosa.*Motivo: Repetido/)).toBeInTheDocument();
        expect([screen.queryByRole('link', { name: 'Despacho' }), ...['Ajustar por conteo', 'Registrar movimiento'].map((name) => screen.queryByRole('button', { name }))].filter(Boolean)).toHaveLength(botones);
    });

    it('un ajuste no se edita, y lo antiguo sin hora solo lo corrige la jefatura', () => {
        expect(puedeEditarMovimiento({ ajuste: 'conteo' }, { id: 1, rol: 'admin' })).toBe(false);
        expect(puedeEditarMovimiento({ usuario_id: 1, registrado_en: null }, { id: 1, rol: 'operador' })).toBe(false);
        expect(puedeEditarMovimiento({ usuario_id: null, registrado_en: null }, { id: 1, rol: 'jefe' })).toBe(true);
    });

    it('al anular avisa de cómo quedan las existencias y exige el motivo', async () => {
        const peticiones = abrir(Movimientos, 'jefe');
        await userEvent.click((await screen.findAllByTitle('Anular'))[0]);
        const ventana = within(await screen.findByRole('dialog'));
        expect(ventana.getByText('Las existencias de «Arroz» pasarán de 30 a −10: quedarán en negativo.')).toBeInTheDocument();
        expect(ventana.getByRole('button', { name: 'Anular' })).toBeDisabled();
        await userEvent.type(ventana.getByLabelText('Motivo'), '  Se repitió ');
        await userEvent.click(ventana.getByRole('button', { name: 'Anular' }));
        await waitFor(() => expect(peticiones.find((p) => p.clave === 'POST /movimientos/1/anular')?.cuerpo).toEqual({ motivo: 'Se repitió' }));
    });

    it('un anulado se puede restaurar', async () => {
        const peticiones = abrir(Movimientos, 'jefe');
        await userEvent.click(await screen.findByTitle('Restaurar'));
        const ventana = within(await screen.findByRole('dialog'));
        expect(ventana.getByText('Las existencias de «Arroz» pasarán de 30 a 35.')).toBeInTheDocument();
        await userEvent.click(ventana.getByRole('button', { name: 'Restaurar' }));
        await waitFor(() => expect(peticiones.some((p) => p.clave === 'POST /movimientos/4/restaurar')).toBe(true));
    });
});

describe('aviso de actividad', () => {
    it('el administrador ve quién ajustó, anuló o desactivó', async () => {
        abrir(Dashboard, 'admin');
        const aviso = await screen.findByRole('region', { name: 'Actividad para revisar' });
        expect(within(aviso).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Rosa: 3 ajustes, 1 anulación', 'Luis: 2 anulaciones, 1 desactivación']);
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
