import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AjusteForm from '../components/movimientos/AjusteForm';
import MovimientoForm from '../components/MovimientoForm';
import Movimientos from '../pages/Movimientos';
import { AuthContext } from '../context/AuthContext';
import { permisosDe } from '../lib/roles';
import { dibujar, fallo, simularServidor } from './servidorFalso';

const RUTAS = {
    'GET /productos/': { data: [
        { id: 1, nombre: 'Leche', categoria: 'grano', unidad: 'bolsa', empaques: [{ nombre: 'caja', unidades: 24 }] },
        { id: 2, nombre: 'Jabón', categoria: 'aseo' },
    ] },
    'GET /periodos/': [{ id: 1, nombre: 'Enero' }],
    'GET /periodos/1/semanas': [],
    'GET /rutas/': [],
    'GET /productos/1/stock': { stock_actual: 100 },
    'GET /productos/2/stock': { stock_actual: -3 },
    'GET /movimientos/': { data: [{ id: 1, periodo_id: 1 }] },
    'POST /movimientos/ajuste': {},
};

async function abrir(rutas = {}) {
    const peticiones = simularServidor({ ...RUTAS, ...rutas });
    const alCerrar = vi.fn();
    dibujar(<AjusteForm onClose={alCerrar} />);
    await screen.findByRole('option', { name: 'Leche' });
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Periodo' })).toHaveValue('1'));
    return {
        alCerrar,
        elegir: async (nombre) => { await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Producto' }), nombre); await screen.findByText('En el sistema'); },
        guardar: () => userEvent.click(screen.getByRole('button', { name: 'Guardar ajuste' })),
        enviados: () => peticiones.filter((p) => p.clave === 'POST /movimientos/ajuste').map((p) => p.cuerpo),
    };
}

describe('ajuste por conteo', () => {
    it('calcula lo que falta a partir de cajas y sueltas', async () => {
        const f = await abrir();
        await f.elegir('Leche');
        await userEvent.type(screen.getByLabelText('Cajas × 24'), '2');
        await userEvent.type(screen.getByLabelText('Bolsas sueltas'), '2');
        expect(screen.getByText('Falta en bodega').parentElement).toHaveTextContent('502 cajas × 24 + 2 bolsas');
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Motivo' }), 'Producto dañado');
        await f.guardar();
        await waitFor(() => expect(f.alCerrar).toHaveBeenCalled());
        expect(f.enviados()[0]).toMatchObject({ producto_id: 1, periodo_id: 1, contado: 50, esperado: 100, motivo: 'dano' });
        expect(f.enviados()[0].envio_id).toHaveLength(32);
    });

    it('admite cero y, si sobra producto, el motivo es el conteo', async () => {
        const f = await abrir();
        await f.elegir('Jabón');
        await userEvent.type(screen.getByLabelText('Cantidad'), '0');
        expect(screen.getByText('Sobra en bodega')).toBeInTheDocument();
        expect(screen.queryByRole('combobox', { name: 'Motivo' })).not.toBeInTheDocument();
        await f.guardar();
        await waitFor(() => expect(f.enviados()[0]).toMatchObject({ contado: 0, esperado: -3, motivo: 'conteo' }));
    });

    it('no envía si está vacío o coincide', async () => {
        const f = await abrir();
        await f.elegir('Leche');
        await f.guardar();
        await userEvent.type(screen.getByLabelText('Bolsas'), '100');
        expect(screen.getByText('Coincide')).toBeInTheDocument();
        await f.guardar();
        expect(f.enviados()).toHaveLength(0);
    });

    it('si las existencias cambiaron, muestra las nuevas y conserva lo contado', async () => {
        let actual = 100;
        const f = await abrir({
            'GET /productos/1/stock': () => ({ stock_actual: actual }),
            'POST /movimientos/ajuste': () => { if (actual === 100) { actual = 90; throw fallo(409, 'Las existencias cambiaron'); } return {}; },
        });
        await f.elegir('Leche');
        await userEvent.type(screen.getByLabelText('Bolsas'), '80');
        await f.guardar();
        await waitFor(() => expect(screen.getByText('En el sistema').parentElement).toHaveTextContent('90'));
        await f.guardar();
        await waitFor(() => expect(f.alCerrar).toHaveBeenCalled());
        const [primero, segundo] = f.enviados();
        expect(segundo).toMatchObject({ contado: 80, esperado: 90 });
        expect(segundo.envio_id).not.toBe(primero.envio_id);
    });
});

describe('lista de movimientos', () => {
    const ajuste = { id: 9, fecha: '2026-01-05T15:00:00Z', producto_id: 2, periodo_id: 1, tipo: 'salida', cantidad: 4, ajuste: 'dano', contado: 16 };
    const abrirLista = (rol, ruta) => {
        const peticiones = simularServidor({ ...RUTAS, 'GET /movimientos/': { data: [ajuste], total: 1, total_pages: 1 } });
        dibujar(<AuthContext.Provider value={{ usuario: { id: 2, rol }, ...permisosDe({ rol }) }}><Movimientos /></AuthContext.Provider>, ruta);
        return peticiones;
    };

    it('muestra el ajuste con su motivo, sin opción de editarlo', async () => {
        const peticiones = abrirLista('jefe', '/?tipo=ajuste');
        const fila = (await screen.findByText('Producto dañado')).closest('tr');
        expect(fila).toHaveTextContent('Se contaron 16');
        expect(fila).toHaveTextContent('−4');
        expect(screen.queryByRole('button', { name: /^Editar/ })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^Eliminar/ })).toBeInTheDocument();
        const { params } = peticiones.find((p) => p.clave === 'GET /movimientos/');
        expect(params.ajuste).toBe(true);
        expect(params.tipo).toBeUndefined();
    });

    it('el operador no puede ajustar', async () => {
        abrirLista('operador', '/');
        await screen.findByText('Producto dañado');
        expect(screen.queryByRole('button', { name: 'Ajustar por conteo' })).not.toBeInTheDocument();
    });
});

it('avisa si el grano ya tiene entradas en el periodo, pero deja registrar otra', async () => {
    const peticiones = simularServidor({
        ...RUTAS, 'POST /movimientos/': {},
        'GET /movimientos/': ({ params }) => (params.producto_id ? { data: [{ id: 3, cantidad: 500, fecha: '2026-01-05T15:00:00Z' }], total: 1 } : { data: [{ id: 1, periodo_id: 1 }] }),
    });
    dibujar(<MovimientoForm onClose={() => {}} />);
    await screen.findByRole('option', { name: 'Leche' });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Producto' }), 'Leche');
    expect(await screen.findByText(/Ya hay 1 entrada de este producto/)).toHaveTextContent('de 500 el 5 ene 2026');
    await userEvent.type(screen.getByLabelText('Cajas × 24'), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    await waitFor(() => expect(peticiones.some((p) => p.clave === 'POST /movimientos/')).toBe(true));
});
