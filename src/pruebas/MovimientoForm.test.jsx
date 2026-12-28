import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MovimientoForm from '../components/MovimientoForm';
import { dibujar, fallo, simularServidor } from './servidorFalso';

const PRODUCTOS = [
    { id: 1, nombre: 'Arroz', categoria: 'grano' },
    { id: 2, nombre: 'Papa', categoria: 'galeria' },
    { id: 3, nombre: 'Jabón', categoria: 'aseo' },
];
const PERIODOS = [
    { id: 1, nombre: 'Enero', fecha_inicio: '2026-01-01T00:00:00', fecha_fin: '2026-01-31T00:00:00' },
    { id: 2, nombre: 'Febrero', fecha_inicio: '2026-02-01T00:00:00', fecha_fin: '2026-02-28T00:00:00' },
];

async function abrir(initialData = null, rutas = {}) {
    const peticiones = simularServidor({
        'GET /productos/': { data: PRODUCTOS },
        'GET /periodos/': PERIODOS,
        'GET /rutas/': [{ id: 1, nombre: 'Ruta Norte' }],
        'GET /periodos/1/semanas': [{ id: 11, numero: 1 }],
        'GET /periodos/2/semanas': [], // periodo sin semanas creadas, como en producción
        'GET /productos/1/stock': { stock_actual: 10 },
        'GET /movimientos/': { data: [] },
        'POST /movimientos/': {},
        'PATCH /movimientos/7': {},
        ...rutas,
    });
    const alCerrar = vi.fn();
    dibujar(<MovimientoForm initialData={initialData} onClose={alCerrar} />);
    await screen.findByRole('option', { name: 'Jabón' });
    await screen.findByRole('option', { name: 'Enero' });
    const lista = (nombre) => screen.getByRole('combobox', { name: nombre });
    return {
        alCerrar, lista,
        elegir: (nombre, opcion) => userEvent.selectOptions(lista(nombre), opcion),
        marcar: (opcion) => userEvent.click(screen.getByRole('radio', { name: opcion })),
        pulsar: (nombre) => userEvent.click(screen.getByRole('button', { name: nombre })),
        semana: () => screen.queryByRole('combobox', { name: /Semana/ }),
        cantidad: screen.getByLabelText('Cantidad'),
        enviados: (clave) => peticiones.filter((p) => p.clave === clave).map((p) => p.cuerpo),
    };
}

// Solo se fija la fecha: los temporizadores siguen siendo reales
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-03-15T12:00:00Z') }));
afterEach(() => vi.useRealTimers());

describe('fecha y periodo', () => {
    it('al editar conserva la hora', async () => {
        const f = await abrir({
            id: 7, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 4, tipo: 'entrada', semana_id: null,
        });
        expect(screen.getByLabelText('Fecha y hora')).toHaveValue('2026-01-05T10:00');
        await f.pulsar('Guardar cambios');
        await waitFor(() => expect(f.alCerrar).toHaveBeenCalled());
        expect(f.enviados('PATCH /movimientos/7')[0].fecha).toBe('2026-01-05T15:00:00Z');
    });

    it('sin movimientos previos no propone periodo', async () => {
        const f = await abrir();
        expect(f.lista('Periodo')).toHaveValue('');
    });

    it('propone el último periodo usado, aunque la fecha sea de otro', async () => {
        // El 15 de enero está dentro de Enero, pero ya se está registrando Febrero
        vi.setSystemTime(new Date('2026-01-15T12:00:00Z'));
        const f = await abrir(null, { 'GET /movimientos/': { data: [{ id: 1, periodo_id: 2 }] } });
        await waitFor(() => expect(f.lista('Periodo')).toHaveValue('2'));
    });

    it('al editar respeta el periodo guardado aunque la fecha sea de otro', async () => {
        const f = await abrir({ id: 7, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 2, cantidad: 4, tipo: 'entrada' });
        expect(f.lista('Periodo')).toHaveValue('2');
    });
});

describe('editar sin alterar lo demás', () => {
    const original = { id: 7, fecha: '2026-01-05T15:00:42Z', producto_id: 1, periodo_id: 2, cantidad: 4, tipo: 'entrada' };
    const guardarCambios = async (f, campo, valor) => {
        await waitFor(() => expect(f.lista('Producto')).toHaveValue('1'));
        fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } });
        await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    };

    it('conserva los segundos de la fecha si no se toca', async () => {
        let enviado;
        const f = await abrir(original, { 'PATCH /movimientos/7': ({ cuerpo }) => { enviado = cuerpo; return {}; } });
        await guardarCambios(f, 'Cantidad', '5');
        await waitFor(() => expect(enviado).toMatchObject({ fecha: original.fecha, cantidad: 5 }));
    });

    it('envía la fecha nueva si se cambia', async () => {
        let enviado;
        const f = await abrir(original, { 'PATCH /movimientos/7': ({ cuerpo }) => { enviado = cuerpo; return {}; } });
        await guardarCambios(f, 'Fecha y hora', '2026-01-06T08:30');
        await waitFor(() => expect(enviado.fecha).toBe(new Date('2026-01-06T08:30').toISOString()));
    });
});

describe('semana', () => {
    it('no se pide para grano', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Arroz');
        expect(f.semana()).toBeNull();
    });

    it('en aseo es obligatoria solo si el periodo tiene semanas', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Jabón');
        await f.elegir('Periodo', 'Enero');
        await screen.findByRole('option', { name: 'Semana 1' });
        expect(f.semana()).toBeRequired();

        await f.elegir('Periodo', 'Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        expect(f.semana()).not.toBeRequired();
    });

    it('en galería siempre es obligatoria en las entradas', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Papa');
        await f.elegir('Periodo', 'Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        expect(f.semana()).toBeRequired();
    });

    it('se limpia al cambiar de periodo', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Jabón');
        await f.elegir('Periodo', 'Enero');
        await screen.findByRole('option', { name: 'Semana 1' });
        await userEvent.selectOptions(f.semana(), '11');
        await f.elegir('Periodo', 'Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        await userEvent.type(f.cantidad, '2');
        await f.pulsar('Registrar');
        await waitFor(() => expect(f.alCerrar).toHaveBeenCalled());
        expect(f.enviados('POST /movimientos/')[0]).toMatchObject({ periodo_id: 2, semana_id: null });
    });
});

describe('stock', () => {
    it('advierte si la salida supera el stock, pero deja registrarla', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Arroz');
        await f.marcar('Salida');
        expect(await screen.findByText('Stock disponible: 10')).toBeInTheDocument();
        await userEvent.type(f.cantidad, '10');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        await userEvent.clear(f.cantidad);
        await userEvent.type(f.cantidad, '12');
        expect(screen.getByRole('status')).toHaveTextContent('supera el stock disponible (10)');

        await f.elegir('Periodo', 'Febrero');
        await f.elegir('Ruta de destino', 'Ruta Norte');
        await f.pulsar('Registrar');
        await waitFor(() => expect(f.alCerrar).toHaveBeenCalled());
        expect(f.enviados('POST /movimientos/')[0]).toMatchObject({ cantidad: 12, tipo: 'salida', ruta_nombre: 'Ruta Norte' });
    });

    it('no acepta cantidad cero', async () => {
        const f = await abrir();
        await userEvent.type(f.cantidad, '0');
        expect(f.cantidad).toBeInvalid();
    });
});

describe('registro', () => {
    it('«Registrar y añadir otro» conserva periodo y destino, y vacía producto y cantidad', async () => {
        const f = await abrir();
        await f.elegir('Producto', 'Arroz');
        await f.marcar('Salida');
        await userEvent.type(f.cantidad, '3');
        await f.elegir('Periodo', 'Febrero');
        await f.elegir('Ruta de destino', 'Ruta Norte');
        await f.pulsar('Registrar y añadir otro');
        await waitFor(() => expect(f.cantidad).toHaveValue(null));
        expect(f.alCerrar).not.toHaveBeenCalled();
        expect(f.enviados('POST /movimientos/')).toHaveLength(1);
        expect(f.lista('Producto')).toHaveValue('');
        expect(f.lista('Periodo')).toHaveValue('2');
        expect(f.lista('Ruta de destino')).toHaveValue('Ruta Norte');
    });

    it('si el servidor lo rechaza, no se pierde lo escrito', async () => {
        const f = await abrir(null, { 'POST /movimientos/': () => { throw fallo(400, 'El GRANO solo puede tener una entrada por periodo.'); } });
        await f.elegir('Producto', 'Arroz');
        await userEvent.type(f.cantidad, '3');
        await f.elegir('Periodo', 'Febrero');
        await f.pulsar('Registrar');
        await waitFor(() => expect(f.enviados('POST /movimientos/')).toHaveLength(1));
        await waitFor(() => expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Registrar' })).toBeEnabled());
        expect(f.alCerrar).not.toHaveBeenCalled();
        expect(f.cantidad).toHaveValue(3);
    });

    it('repite el envío al reintentar y usa otro para el siguiente registro', async () => {
        let cortes = 1;
        const f = await abrir(null, { 'POST /movimientos/': () => { if (cortes-- > 0) throw new Error('corte'); return {}; } });
        await f.elegir('Periodo', 'Enero');
        for (const intento of [1, 2, 3]) {
            if (intento !== 2) {
                await f.elegir('Producto', 'Arroz');
                await userEvent.type(screen.getByLabelText('Cantidad'), '5');
            }
            await f.pulsar('Registrar y añadir otro');
            await waitFor(() => expect(f.enviados('POST /movimientos/')).toHaveLength(intento));
            await waitFor(() => expect(screen.getByRole('button', { name: 'Registrar y añadir otro' })).toBeEnabled());
        }
        const [primero, segundo, tercero] = f.enviados('POST /movimientos/').map((e) => e.envio_id);
        expect(primero).toMatch(/^[0-9a-f]{32}$/);
        expect(segundo).toBe(primero);
        expect(tercero).not.toBe(primero);
    });

    it('conserva la ruta de un movimiento aunque ya no esté en el catálogo', async () => {
        const f = await abrir({ id: 7, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 4, tipo: 'salida', destino_tipo: 'ruta', ruta_nombre: 'Ruta Vieja' });
        expect(f.lista('Ruta de destino')).toHaveValue('Ruta Vieja');
    });
});
