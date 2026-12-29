import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MovimientoForm from '../components/MovimientoForm';
import MovimientosTable from '../components/movimientos/MovimientosTable';
import ProductForm from '../components/productos/ProductForm';
import Despacho from '../pages/Despacho';
import { AuthContext } from '../context/AuthContext';
import { enEmpaques, equivalencias, errorCasillas, etiquetaSueltas, leerDescripcion, medidaTotal, presentacion } from '../lib/unidades';
import { dibujar, simularServidor } from './servidorFalso';

const LECHE = { id: 1, nombre: 'Leche', categoria: 'grano', unidad: 'bolsa', contenido: 500, contenido_medida: 'g', empaques: [{ nombre: 'caja', unidades: 24 }, { nombre: 'caja', unidades: 12 }] };

describe('cuentas', () => {
    it('expresa un total en el empaque habitual y las sueltas', () => {
        expect(enEmpaques(245, LECHE.empaques)).toBe('10 cajas × 24 + 5');
        expect(enEmpaques(245, LECHE.empaques, 'bolsa')).toBe('10 cajas × 24 + 5 bolsas');
        expect(enEmpaques(24, LECHE.empaques)).toBe('1 caja × 24');
        expect(enEmpaques(23, LECHE.empaques)).toBe('');
        expect(enEmpaques(-48, LECHE.empaques)).toBe('');
        expect(enEmpaques(0.3, [{ nombre: 'caja', unidades: 0.1 }])).toBe('3 cajas × 0,1');
    });

    it('calcula el peso o volumen total', () => {
        expect(medidaTotal(24, LECHE)).toBe('12 kg');
        expect(medidaTotal(1, LECHE)).toBe('500 g');
        expect(medidaTotal(12, { contenido: 900, contenido_medida: 'ml' })).toBe('10,8 L');
        expect(medidaTotal(25, { contenido: 1, contenido_medida: 'lb' })).toBe('12,5 kg');
        expect(medidaTotal(5, {})).toBe('');
        expect(presentacion(LECHE)).toBe('bolsa de 500 g · caja × 24 · caja × 12');
    });

    it.each([
        ['LECHE EN POLVO POR 380 GR\nCAJAS POR 30 UN', { contenido: 380, contenido_medida: 'g', empaques: [{ nombre: 'caja', unidades: 30 }] }],
        ['TACOS DE GALLETA POR 100 GR\nCAJAS POR 72 TACOS', { unidad: 'taco', contenido: 100, contenido_medida: 'g', empaques: [{ nombre: 'caja', unidades: 72 }] }],
        ['ARROBAS POR 25 LIBRAS (12.5) KILOS)', { unidad: 'libra', empaques: [{ nombre: 'arroba', unidades: 25 }] }],
        ['ACEITE POR 500 CC', { contenido: 500, contenido_medida: 'ml' }],
        ['CAJA POR 500 GR', { contenido: 500, contenido_medida: 'g' }],
        ['Bolsas de basura semi industrial de 60x90', null],
        [null, null],
    ])('lee «%s»', (texto, esperado) => expect(leerDescripcion(texto)).toEqual(esperado));
});

describe('registrar por empaques', () => {
    const abrir = async (initialData) => {
        const enviados = [];
        const guardar = ({ cuerpo }) => { enviados.push(cuerpo); return {}; };
        simularServidor({
            'GET /productos/': { data: [LECHE, { id: 2, nombre: 'Sal', categoria: 'grano' }] },
            'GET /periodos/': [{ id: 1, nombre: 'Enero' }], 'GET /periodos/1/semanas': [], 'GET /rutas/': [{ id: 1, nombre: 'Norte' }],
            'GET /movimientos/': { data: [{ id: 9, periodo_id: 1 }] }, 'GET /productos/stock': { 1: 100 }, 'GET /productos/1/stock': { stock_actual: 100 }, 'GET /productos/2/stock': { stock_actual: 0 },
            'POST /movimientos/': guardar, 'PATCH /movimientos/7': guardar, 'POST /movimientos/despacho': guardar,
        });
        if (initialData !== 'despacho') dibujar(<MovimientoForm initialData={initialData} onClose={vi.fn()} />);
        else dibujar(<AuthContext.Provider value={{ usuario: { id: 5 } }}><Despacho /></AuthContext.Provider>);
        await screen.findByRole('option', { name: 'Enero' });
        return enviados;
    };
    const guardar = (nombre) => userEvent.click(screen.getByRole('button', { name: nombre }));

    const escribir = (etiqueta, valor) => userEvent.type(screen.getByLabelText(etiqueta), valor);
    const elegir = async (nombre) => {
        await screen.findByRole('option', { name: 'Leche' });
        await userEvent.selectOptions(screen.getByLabelText('Producto'), nombre);
    };

    it.each(['Entrada', 'Salida'])('%s: combina empaques distintos y sueltas, y muestra el total', async (tipo) => {
        const enviados = await abrir(null);
        await userEvent.click(screen.getByLabelText(tipo));
        await elegir('Leche');
        if (tipo === 'Salida') await userEvent.selectOptions(await screen.findByLabelText('Ruta de destino'), 'Norte');
        await escribir('Cajas × 24', '2');
        await escribir('Cajas × 12', '1');
        await escribir('Bolsas sueltas', '5');
        expect(screen.getByText('2 cajas × 24 + 1 caja × 12 + 5 bolsas')).toBeInTheDocument();
        expect(screen.getByText('65 bolsas').parentElement).toHaveTextContent('65 bolsas (32,5 kg)');
        expect(await screen.findByText(tipo === 'Salida' ? 'Quedarán 35' : 'Quedarán 165')).toBeInTheDocument();
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0]).toMatchObject({
            cantidad: 65, empaques: [{ nombre: 'caja', unidades: 24, cantidad: 2 }, { nombre: 'caja', unidades: 12, cantidad: 1 }],
        }));
    });

    it('admite el total en unidades y rechaza todo vacío o en cero', async () => {
        const enviados = await abrir(null);
        await elegir('Leche');
        await guardar('Registrar');
        await escribir('Cajas × 24', '0');
        await guardar('Registrar');
        expect(enviados).toHaveLength(0);
        await escribir('Bolsas', '30');
        // Al escribirlo todo en unidades, enseña a cuántos empaques equivalen
        expect(screen.getByText('1 caja × 24 + 6 bolsas')).toBeInTheDocument();
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 30, empaques: null }));
    });

    it('al cambiar de producto no arrastra lo escrito', async () => {
        const enviados = await abrir(null);
        await elegir('Leche');
        await escribir('Cajas × 24', '2');
        await elegir('Sal');
        expect(screen.queryByLabelText('Cajas × 24')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Cantidad')).toHaveValue(null);
        await escribir('Cantidad', '10');
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 10, empaques: null }));
    });

    it('al editar conserva un empaque que el producto ya no tiene', async () => {
        const empaques = [{ nombre: 'caja', unidades: 20, cantidad: 10 }];
        const enviados = await abrir({ id: 7, fecha: '2026-01-05T15:00:42Z', producto_id: 1, periodo_id: 1, tipo: 'entrada', cantidad: 203, empaques });
        expect(await screen.findByLabelText('Cajas × 20')).toHaveValue(10);
        await waitFor(() => expect(screen.getByLabelText('Bolsas sueltas')).toHaveValue(3));
        expect(screen.getByLabelText('Cajas × 24')).toHaveValue(null);
        await guardar('Guardar cambios');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 203, empaques }));
    });

    it('en el despacho cada producto admite empaques y sueltas', async () => {
        sessionStorage.clear();
        const enviados = await abrir('despacho');
        await userEvent.selectOptions(await screen.findByLabelText('Ruta de destino'), 'Norte');
        await userEvent.type(await screen.findByLabelText('Leche: Cajas × 24'), '4{Enter}');
        expect(screen.getByLabelText('Leche: Cajas × 12')).toHaveFocus();
        await escribir('Leche: Bolsas sueltas', '7');
        expect(screen.getByText(/^Stock 100 bolsas/)).toHaveTextContent('Stock 100 bolsas · quedarán −3');
        expect(screen.getByText('Faltan 3 bolsas · 1,5 kg')).toBeInTheDocument();
        expect(screen.getByText(/^Salen/)).toHaveTextContent('Salen 103 bolsas = 4 cajas × 24 + 7 bolsas · 51,5 kg');
        await guardar('Registrar despacho');
        expect(within(screen.getByRole('dialog')).getByRole('listitem')).toHaveTextContent('Leche4 cajas × 24 + 7 bolsas103 bolsas');
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0].items).toEqual([{ producto_id: 1, cantidad: 103, empaques: [{ nombre: 'caja', unidades: 24, cantidad: 4 }] }]));
    });

    it('en el despacho calcula igual si se escribe todo en unidades', async () => {
        sessionStorage.clear();
        const enviados = await abrir('despacho');
        await userEvent.selectOptions(await screen.findByLabelText('Ruta de destino'), 'Norte');
        await escribir('Leche: Bolsas', '53');
        expect(screen.getByText(/^Salen/)).toHaveTextContent('Salen 53 bolsas = 2 cajas × 24 + 5 bolsas · 26,5 kg');
        await guardar('Registrar despacho');
        expect(within(screen.getByRole('dialog')).getByRole('listitem')).toHaveTextContent('Leche2 cajas × 24 + 5 bolsas53 bolsas');
        await guardar('Registrar');
        // Se guarda tal como se escribió: el equivalente solo se muestra
        await waitFor(() => expect(enviados[0].items).toEqual([{ producto_id: 1, cantidad: 53, empaques: null }]));
    });

    it('la lista muestra el equivalente también en lo registrado en unidades', () => {
        const m = { fecha: '2026-01-05T15:00:00Z', tipo: 'entrada', periodo_id: 1 };
        dibujar(<MovimientosTable puedeEditar={() => true} movimientos={[{ ...m, id: 1, producto_id: 1, cantidad: 53 }, { ...m, id: 2, producto_id: 1, cantidad: 60, empaques: [{ nombre: 'caja', unidades: 12, cantidad: 5 }] }, { ...m, id: 3, producto_id: 2, cantidad: 53 }]}
            onEdit={vi.fn()} getProdName={() => 'x'} getPeriodoName={() => ''} getProducto={(id) => (id === 1 ? LECHE : { id: 2 })} />);
        const cantidades = screen.getAllByRole('row').slice(1).map((f) => f.querySelectorAll('td')[2].textContent);
        expect(cantidades).toEqual(['532 cajas × 24+ 5 bolsas', '605 cajas × 12', '53']);
    });

    it('en negativo dice cuánto hace falta según los empaques', () => {
        expect(equivalencias(-53, LECHE)).toEqual(['Faltan 2 cajas × 24 + 5 bolsas', '26,5 kg']);
        expect(equivalencias(-24, LECHE)).toEqual(['Falta 1 caja × 24', '12 kg']);
        expect(equivalencias(-7, LECHE)).toEqual(['Faltan 7 bolsas', '3,5 kg']);
        expect(equivalencias(53, LECHE)).toEqual(['2 cajas × 24 + 5 bolsas', '26,5 kg']);
        expect(equivalencias(-7198, { empaques: [{ nombre: 'paquete', unidades: 100 }] })).toEqual(['Faltan 71 paquetes × 100 + 98']);
        expect(equivalencias(-1500, { contenido: 400, contenido_medida: 'g' })).toEqual(['Faltan 600 kg']);
        // Sin nada configurado basta el número; los restos de decimales no son un faltante
        expect(equivalencias(-9, {})).toEqual([]);
        expect(equivalencias(-0.00001, LECHE)).toEqual([]);
    });

    it('explica que los empaques se cuentan enteros, aunque el producto esté oculto por la búsqueda', () => {
        const con = (valores) => errorCasillas(LECHE.empaques, valores);
        expect(con({ 'caja|24': '2.5' })).toMatch('enteros');
        expect(con({ 'caja|24': '2', sueltas: '-1' })).toMatch('mayor que cero');
        expect(con({ sueltas: '0' })).toMatch('mayor que cero');
        expect(con({ 'caja|24': '2' })).toBe('');
    });

    it('nombra las sueltas según la unidad', () => {
        expect(etiquetaSueltas({ unidad: 'libra' }, true, true)).toBe('Libras sueltas');
        expect(etiquetaSueltas({ unidad: 'libra' }, true, false)).toBe('Libras');
        expect(etiquetaSueltas({ unidad: 'paquete' }, true, true)).toBe('Paquetes sueltos');
        expect(etiquetaSueltas({}, true, true)).toBe('Unidades sueltas');
        expect(etiquetaSueltas({ unidad: 'libra' }, false)).toBe('Cantidad (libras)');
        expect(etiquetaSueltas({}, false)).toBe('Cantidad');
    });
});

describe('presentación del producto', () => {
    it('propone lo que dice la descripción, pero solo lo aplica si se acepta', async () => {
        const peticiones = simularServidor({ 'PUT /productos/3': {} });
        dibujar(<ProductForm producto={{ id: 3, nombre: 'Leche', categoria: 'grano', descripcion: 'LECHE POR 380 GR CAJAS POR 30 UN' }} onClose={vi.fn()} />);
        expect(screen.queryByLabelText('Empaque 1')).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Usar' }));
        await userEvent.click(screen.getByRole('button', { name: 'Añadir empaque' }));
        await userEvent.type(screen.getByLabelText('Cantidad por empaque 2'), '12');
        await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
        await waitFor(() => expect(peticiones[0]?.cuerpo).toMatchObject({
            contenido: 380, contenido_medida: 'g', empaques: [{ nombre: 'caja', unidades: 30 }, { nombre: 'caja', unidades: 12 }],
        }));
    });
});
