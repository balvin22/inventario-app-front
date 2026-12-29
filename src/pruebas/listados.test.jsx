import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Paginacion from '../components/ui/Paginacion';
import Productos from '../pages/Productos';
import Dashboard from '../pages/Dashboard';
import Periodo from '../pages/Periodo';
import { AuthContext } from '../context/AuthContext';
import { permisosDe } from '../lib/roles';
import { formatearFecha, formatearNumero } from '../lib/formato';
import { dibujar, fallo, simularServidor } from './servidorFalso';

const lista = (n) => ({ data: [{ id: n, nombre: `Producto ${n}`, categoria: 'aseo' }], total: 2, total_pages: 2 });
const productos = (rutas, ruta) => {
    const peticiones = simularServidor({ 'GET /productos/stats': { all: 2, grano: 0, galeria: 0, aseo: 2 }, ...rutas });
    dibujar(<AuthContext.Provider value={permisosDe({ rol: 'admin' })}><Productos /></AuthContext.Provider>, ruta);
    return peticiones;
};

describe('paginación', () => {
    it('sin resultados no permite avanzar', () => {
        const { container } = render(<Paginacion page={1} totalPages={0} setPage={() => {}} />);
        expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
        expect(container).toHaveTextContent('Página 1 de 1');
    });

    it('permite avanzar si quedan páginas', () => {
        render(<Paginacion page={1} totalPages={2} setPage={() => {}} />);
        expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    });

    it('vuelve a la última página si la actual dejó de existir', () => {
        const setPage = vi.fn();
        render(<Paginacion page={3} totalPages={2} setPage={setPage} />);
        expect(setPage).toHaveBeenCalledWith(2);
    });
});

describe('listado de productos', () => {
    it('lee los filtros de la dirección y al buscar vuelve a la primera página', async () => {
        const peticiones = productos({ 'GET /productos/': ({ params }) => lista(params.page) }, '/?categoria=aseo&pagina=2');
        expect(await screen.findByText('Producto 2')).toBeInTheDocument();
        await userEvent.type(screen.getByRole('searchbox'), 'jab');
        await waitFor(() => expect(peticiones.at(-1).params).toMatchObject({ search: 'jab', categoria: 'aseo', page: 1 }));
        // Una sola consulta por búsqueda, no una por tecla
        expect(peticiones.filter((p) => p.params?.search)).toHaveLength(1);
    });

    it('una respuesta lenta no sustituye a la búsqueda más reciente', async () => {
        let responderLenta;
        productos({
            'GET /productos/': ({ params }) => (params.search === 'a' ? new Promise((r) => { responderLenta = () => r(lista(77)); }) : lista(params.search ? 5 : 1)),
        });
        await screen.findByText('Producto 1');
        await userEvent.type(screen.getByRole('searchbox'), 'a');
        await waitFor(() => expect(responderLenta).toBeDefined());
        await userEvent.type(screen.getByRole('searchbox'), 'b');
        expect(await screen.findByText('Producto 5')).toBeInTheDocument();
        responderLenta();
        await new Promise((r) => setTimeout(r, 50));
        expect(screen.queryByText('Producto 77')).not.toBeInTheDocument();
    });

    it('si falla la carga lo explica y permite reintentar', async () => {
        let falla = true;
        productos({ 'GET /productos/': () => { if (falla) throw fallo(422, 'x'); return lista(1); } });
        const reintentar = await screen.findByRole('button', { name: 'Reintentar' });
        falla = false;
        await userEvent.click(reintentar);
        expect(await screen.findByText('Producto 1')).toBeInTheDocument();
    });

    it('pide confirmación antes de eliminar', async () => {
        const peticiones = productos({ 'GET /productos/': lista(1), 'DELETE /productos/1': {} });
        const borrados = () => peticiones.filter((p) => p.clave === 'DELETE /productos/1').length;
        await userEvent.click(await screen.findByTitle('Eliminar'));
        await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
        await userEvent.click(screen.getByTitle('Eliminar'));
        await userEvent.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(borrados()).toBe(0);

        await userEvent.click(screen.getByTitle('Eliminar'));
        expect(screen.getByRole('dialog')).toHaveTextContent('Si tiene movimientos, el sistema no dejará eliminarlo');
        // Hay que confirmar que se leyó, y eso no se recuerda para la próxima vez
        expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled();
        await userEvent.click(screen.getByLabelText('Entiendo lo que va a pasar'));
        await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
        await waitFor(() => expect(borrados()).toBe(1));
    });
});

describe('tablero', () => {
    const matriz = {
        headers: [{ id: 1, nombre: 'Enero' }],
        data: [{
            producto_id: 1, nombre: 'Arroz', categoria: 'grano',
            global: { entradas: 0.3, salidas: 4.3, balance: -4.000000001 }, periodos: { 1: { entradas: 0.3, salidas: 4.3, balance: -4.000000001 } },
        }],
        pagination: { total: 1, total_pages: 1 },
    };

    it('las cifras del resumen filtran la tabla', async () => {
        const peticiones = simularServidor({
            'GET /periodos/': [], 'GET /reportes/dashboard/matrix/global': { ...matriz, resumen: { total: 9, disponible: 5, agotado: 1, negativo: 3 } },
        });
        dibujar(<AuthContext.Provider value={permisosDe({ rol: 'operador' })}><Dashboard /></AuthContext.Provider>);
        await userEvent.click(await screen.findByRole('button', { name: /En negativo/ }));
        await waitFor(() => expect(peticiones.at(-1).params.estado).toBe('negativo'));
    });

    it('funciona con una API anterior que todavía no envía el resumen', async () => {
        simularServidor({ 'GET /periodos/': [], 'GET /reportes/dashboard/matrix/global': matriz });
        dibujar(<AuthContext.Provider value={permisosDe({ rol: 'operador' })}><Dashboard /></AuthContext.Provider>);
        expect(await screen.findByText('Arroz')).toBeInTheDocument();
        expect(screen.queryByText('En negativo')).not.toBeInTheDocument();
        expect(screen.getAllByText('−4')).toHaveLength(2);
    });

    it('el detalle del periodo cuadra los saldos y suma las salidas por ruta', async () => {
        const salida = { producto: 'Arroz', categoria: 'grano', cantidad: 2 };
        simularServidor({
            'GET /periodos/': [], 'GET /reportes/dashboard/matrix/undefined': {
                semanas_header: [], data: [{ producto_id: 1, nombre: 'Arroz', categoria: 'grano', resumen: { inicial: 12, entradas: 0, salidas: 5, balance: -5, final: 7 }, semanas: {} }],
                rutas_completas: { 'Ruta Norte': { 1: [salida, { ...salida, cantidad: 3 }] } }, terceros_completos: {}, pagination: { total: 1, total_pages: 1 },
            },
        });
        dibujar(<Periodo />);
        const fila = await screen.findByRole('row', { name: /Arroz/ });
        expect([...fila.querySelectorAll('td')].map((c) => c.textContent)).toEqual(['12', '–', '−5', '7']);
        const productosRuta = await screen.findByRole('list', { name: 'Productos de Ruta Norte' });
        expect(productosRuta).toHaveTextContent(/^Arroz5$/);
        // Sin semanas creadas no se ofrece elegir semana
        expect(screen.queryByLabelText('Semana de Ruta Norte')).not.toBeInTheDocument();
    });
});

describe('formato', () => {
    it('redondea y no muestra −0', () => {
        expect(formatearNumero(0.1 + 0.2)).toBe('0,3');
        expect(formatearNumero(-0.0000001)).toBe('0');
        expect(formatearNumero(-1234.5)).toBe('−1.234,5');
        expect(formatearFecha('2026-01-05T00:00:00')).toBe('5 ene 2026');
    });
});
