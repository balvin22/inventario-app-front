import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MovimientoForm from '../components/MovimientoForm';
import { simularServidor } from './servidorFalso';

const PRODUCTOS = [
    { id: 1, nombre: 'Arroz', categoria: 'grano' },
    { id: 2, nombre: 'Papa', categoria: 'galeria' },
    { id: 3, nombre: 'Jabón', categoria: 'aseo' },
];

async function abrir(initialData = null) {
    const peticiones = simularServidor({
        'GET /productos/': { data: PRODUCTOS },
        'GET /periodos/': [{ id: 1, nombre: 'Enero' }, { id: 2, nombre: 'Febrero' }],
        'GET /rutas/': [{ id: 1, nombre: 'Ruta Norte' }],
        'GET /periodos/1/semanas': [{ id: 11, numero: 1 }],
        'GET /periodos/2/semanas': [], // periodo sin semanas creadas, como en producción
        'GET /productos/1/stock': { stock_actual: 10 },
        'POST /movimientos/': {},
        'PATCH /movimientos/7': {},
    });
    const alGuardar = vi.fn();
    const { container } = render(<MovimientoForm initialData={initialData} onClose={() => {}} onSuccess={alGuardar} />);
    await screen.findByRole('option', { name: 'Jabón' });
    // Las etiquetas no están asociadas a los campos: se localizan por sus opciones
    const lista = (opcion) => [...container.querySelectorAll('select')]
        .find((s) => [...s.options].some((o) => o.text.includes(opcion)));
    return {
        peticiones, alGuardar, lista,
        elegir: (opcion) => userEvent.selectOptions(lista(opcion), screen.getByRole('option', { name: new RegExp(opcion) })),
        semana: () => screen.queryByText('Semana')?.parentElement.querySelector('select') ?? null,
        fecha: container.querySelector('input[type=datetime-local]'),
        cantidad: container.querySelector('input[type=number]'),
        guardar: () => userEvent.click(container.querySelector('button[type=submit]')),
        enviado: (clave) => peticiones.find((p) => p.clave === clave)?.cuerpo,
    };
}

describe('fecha', () => {
    it('al editar conserva la hora', async () => {
        const f = await abrir({
            id: 7, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 4, tipo: 'entrada', semana_id: null,
        });
        expect(f.fecha).toHaveValue('2026-01-05T10:00');
        await f.guardar();
        await waitFor(() => expect(f.alGuardar).toHaveBeenCalled());
        expect(f.enviado('PATCH /movimientos/7').fecha).toBe('2026-01-05T15:00:00.000Z');
    });
});

describe('semana', () => {
    it('no se pide para grano', async () => {
        const f = await abrir();
        await f.elegir('Arroz');
        expect(f.semana()).toBeNull();
    });

    it('en aseo es obligatoria solo si el periodo tiene semanas', async () => {
        const f = await abrir();
        await f.elegir('Jabón');
        await f.elegir('Enero');
        await screen.findByRole('option', { name: 'Semana 1' });
        expect(f.semana()).toBeRequired();

        await f.elegir('Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        expect(f.semana()).not.toBeRequired();
    });

    it('en galería siempre es obligatoria en las entradas', async () => {
        const f = await abrir();
        await f.elegir('Papa');
        await f.elegir('Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        expect(f.semana()).toBeRequired();
    });

    it('se limpia al cambiar de periodo', async () => {
        const f = await abrir();
        await f.elegir('Jabón');
        await f.elegir('Enero');
        await screen.findByRole('option', { name: 'Semana 1' });
        await userEvent.selectOptions(f.semana(), '11');
        await f.elegir('Febrero');
        await screen.findByRole('option', { name: 'Sin semanas creadas' });
        await userEvent.type(f.cantidad, '2');
        await f.guardar();
        await waitFor(() => expect(f.alGuardar).toHaveBeenCalled());
        expect(f.enviado('POST /movimientos/')).toMatchObject({ periodo_id: 2, semana_id: null });
    });
});

describe('stock', () => {
    it('advierte si la salida supera el stock, pero deja registrarla', async () => {
        const f = await abrir();
        await f.elegir('Arroz');
        await f.elegir('Salida');
        expect(await screen.findByText('Stock disponible: 10')).toBeInTheDocument();
        await userEvent.type(f.cantidad, '10');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        await userEvent.clear(f.cantidad);
        await userEvent.type(f.cantidad, '12');
        expect(screen.getByRole('status')).toHaveTextContent('supera el stock disponible (10)');

        await f.elegir('Febrero');
        await f.elegir('Ruta Norte');
        await f.guardar();
        await waitFor(() => expect(f.alGuardar).toHaveBeenCalled());
        expect(f.enviado('POST /movimientos/')).toMatchObject({ cantidad: 12, tipo: 'salida', ruta_nombre: 'Ruta Norte' });
    });

    it('no acepta cantidad cero', async () => {
        const f = await abrir();
        await userEvent.type(f.cantidad, '0');
        expect(f.cantidad).toBeInvalid();
    });
});
