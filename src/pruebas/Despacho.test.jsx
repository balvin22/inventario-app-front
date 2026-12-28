import { afterEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Despacho from '../pages/Despacho';
import { AuthContext } from '../context/AuthContext';
import { dibujar, fallo, simularServidor } from './servidorFalso';

const abrir = async (rutas = {}, usuario = { id: 1 }) => {
    const peticiones = simularServidor({
        'GET /productos/': { data: [{ id: 1, nombre: 'Arroz', categoria: 'grano' }, { id: 2, nombre: 'Lenteja', categoria: 'grano' }, { id: 3, nombre: 'Jabón', categoria: 'aseo' }] },
        'GET /productos/stock': { 1: 10, 3: 2 },
        'GET /periodos/': [{ id: 1, nombre: 'Enero' }, { id: 2, nombre: 'Febrero' }],
        'GET /periodos/2/semanas': [],
        'GET /movimientos/': { data: [{ id: 9, periodo_id: 2 }] },
        'GET /rutas/': [{ id: 1, nombre: 'Ruta Norte' }],
        'POST /movimientos/despacho': { registrados: 2 },
        ...rutas,
    });
    const vista = dibujar(<AuthContext.Provider value={{ usuario }}><Despacho /></AuthContext.Provider>);
    await screen.findByText(/^Stock 10/);
    await screen.findByRole('option', { name: 'Ruta Norte' });
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Periodo' })).toHaveValue('2'));
    return {
        ...vista,
        cantidad: (nombre) => screen.getByRole('spinbutton', { name: new RegExp(nombre) }),
        elegirRuta: () => userEvent.selectOptions(screen.getByRole('combobox', { name: 'Ruta de destino' }), 'Ruta Norte'),
        registrar: () => userEvent.click(screen.getByRole('button', { name: 'Registrar despacho' })),
        confirmar: () => userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar' })),
        enviados: () => peticiones.filter((p) => p.clave === 'POST /movimientos/despacho').map((p) => p.cuerpo),
    };
};

afterEach(() => sessionStorage.clear());

describe('despacho', () => {
    it('envía en una sola petición los productos con cantidad', async () => {
        const f = await abrir();
        await f.elegirRuta();
        await userEvent.type(f.cantidad('Arroz'), '4{Enter}');
        expect(f.cantidad('Lenteja')).toHaveFocus(); // Intro avanza, no envía
        await userEvent.type(f.cantidad('Jabón'), '2.5');
        expect(screen.getByText('Stock 10 · quedarán 6')).toBeInTheDocument();
        expect(screen.getByText('1 supera el stock')).toBeInTheDocument();
        await f.registrar();
        const repaso = screen.getByRole('dialog');
        expect(repaso).toHaveTextContent('2 salidas para «Ruta Norte» en Febrero.');
        expect(within(repaso).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Arroz4', 'Jabón2,5']);
        expect(repaso).toHaveTextContent('1 producto supera el stock.');
        expect(f.enviados()).toHaveLength(0);
        await f.confirmar();
        await waitFor(() => expect(f.enviados()).toHaveLength(1));
        expect(f.enviados()[0]).toMatchObject({
            periodo_id: 2, semana_id: null, destino_tipo: 'ruta', ruta_nombre: 'Ruta Norte', nota_terceros: null,
            items: [{ producto_id: 1, cantidad: 4, empaques: null }, { producto_id: 3, cantidad: 2.5, empaques: null }],
        });
        await waitFor(() => expect(sessionStorage).toHaveLength(0));
    });

    it('la búsqueda no pierde lo ya escrito', async () => {
        const f = await abrir();
        await f.elegirRuta();
        await userEvent.type(f.cantidad('Arroz'), '4');
        await userEvent.type(screen.getByRole('searchbox'), 'jab');
        expect(screen.queryByText('Arroz')).not.toBeInTheDocument();
        await f.registrar();
        await f.confirmar();
        await waitFor(() => expect(f.enviados()[0].items).toEqual([{ producto_id: 1, cantidad: 4, empaques: null }]));
    });

    it('no envía un despacho sin productos', async () => {
        const f = await abrir();
        await f.elegirRuta();
        await f.registrar();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(f.enviados()).toHaveLength(0);
    });

    it('recupera lo escrito al volver, solo para la misma persona, y permite descartarlo', async () => {
        let f = await abrir();
        await userEvent.type(f.cantidad('Arroz'), '4');
        f.unmount();
        f = await abrir({}, { id: 2 });
        expect(f.cantidad('Arroz')).toHaveValue(null);
        f.unmount();
        f = await abrir();
        expect(f.cantidad('Arroz')).toHaveValue(4);
        await userEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }));
        expect(f.cantidad('Arroz')).toHaveValue(null);
    });

    it('recupera un borrador guardado por la versión anterior', async () => {
        sessionStorage.setItem('despacho_1', JSON.stringify({ fecha: '2026-02-01T08:00', periodo_id: null, semana_id: '', destino_tipo: 'ruta', ruta_nombre: '', nota_terceros: '', cantidades: { 1: '7', 2: '' } }));
        const f = await abrir();
        expect(f.cantidad('Arroz')).toHaveValue(7);
        expect(f.cantidad('Lenteja')).toHaveValue(null);
        expect(JSON.parse(sessionStorage.getItem('despacho_1')).envio_id).toMatch(/^[0-9a-f]{32}$/);
    });

    it('al reintentar tras un corte repite el mismo envío, y cambia si ya se guardó con otros datos', async () => {
        const respuestas = [() => { throw new Error('corte'); }, () => { throw fallo(409, 'Ya se había guardado con otros datos.'); }, () => ({ registrados: 1 })];
        const f = await abrir({ 'POST /movimientos/despacho': () => respuestas.shift()() });
        await f.elegirRuta();
        await userEvent.type(f.cantidad('Arroz'), '4');
        for (const intento of [1, 2, 3]) {
            await waitFor(() => expect(screen.getByRole('button', { name: 'Registrar despacho' })).toBeEnabled());
            await f.registrar();
            await f.confirmar();
            await waitFor(() => expect(f.enviados()).toHaveLength(intento));
        }
        const [primero, segundo, tercero] = f.enviados().map((e) => e.envio_id);
        expect(primero).toMatch(/^[0-9a-f]{32}$/);
        expect(segundo).toBe(primero);
        expect(tercero).not.toBe(primero);
    });

    it('si el servidor lo rechaza, conserva las cantidades', async () => {
        const f = await abrir({ 'POST /movimientos/despacho': () => { throw fallo(404, 'Uno de los productos ya no existe.'); } });
        await f.elegirRuta();
        await userEvent.type(f.cantidad('Arroz'), '4');
        await f.registrar();
        await f.confirmar();
        await waitFor(() => expect(f.enviados()).toHaveLength(1));
        await waitFor(() => expect(screen.getByRole('button', { name: 'Registrar despacho' })).toBeEnabled());
        expect(f.cantidad('Arroz')).toHaveValue(4);
    });
});
