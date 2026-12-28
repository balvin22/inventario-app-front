import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MovimientoForm from '../components/MovimientoForm';
import ProductForm from '../components/productos/ProductForm';
import Despacho from '../pages/Despacho';
import { AuthContext } from '../context/AuthContext';
import { enEmpaques, leerDescripcion, medidaTotal, presentacion } from '../lib/unidades';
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
            'GET /movimientos/': { data: [{ id: 9, periodo_id: 1 }] }, 'GET /productos/stock': { 1: 100 },
            'POST /movimientos/': guardar, 'PATCH /movimientos/7': guardar, 'POST /movimientos/despacho': guardar,
        });
        if (initialData !== 'despacho') dibujar(<MovimientoForm initialData={initialData} onClose={vi.fn()} />);
        else dibujar(<AuthContext.Provider value={{ usuario: { id: 5 } }}><Despacho /></AuthContext.Provider>);
        await screen.findByRole('option', { name: 'Enero' });
        return enviados;
    };
    const guardar = (nombre) => userEvent.click(screen.getByRole('button', { name: nombre }));

    it('suma cajas y sueltas, y guarda cómo se contó', async () => {
        const enviados = await abrir(null);
        await screen.findByRole('option', { name: 'Leche' });
        await userEvent.selectOptions(screen.getByLabelText('Producto'), 'Leche');
        await userEvent.selectOptions(screen.getByLabelText('Contada en'), 'caja × 24');
        await userEvent.type(screen.getByLabelText('Cantidad'), '10');
        await userEvent.type(screen.getByLabelText('Más sueltas'), '5');
        expect(screen.getByText('245 bolsas').parentElement).toHaveTextContent('Total: 245 bolsas (122,5 kg)');
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 245, empaque_nombre: 'caja', empaque_unidades: 24, empaque_cantidad: 10 }));
    });

    it('al cambiar de producto no arrastra el empaque', async () => {
        const enviados = await abrir(null);
        await screen.findByRole('option', { name: 'Leche' });
        await userEvent.selectOptions(screen.getByLabelText('Producto'), 'Leche');
        await userEvent.selectOptions(screen.getByLabelText('Contada en'), 'caja × 24');
        await userEvent.selectOptions(screen.getByLabelText('Producto'), 'Sal');
        expect(screen.queryByLabelText('Contada en')).not.toBeInTheDocument();
        await userEvent.type(screen.getByLabelText('Cantidad'), '10');
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 10, empaque_nombre: null, empaque_unidades: null, empaque_cantidad: null }));
    });

    it('al editar conserva un empaque que el producto ya no tiene', async () => {
        const enviados = await abrir({ id: 7, fecha: '2026-01-05T15:00:42Z', producto_id: 1, periodo_id: 1, tipo: 'entrada', cantidad: 203, empaque_nombre: 'caja', empaque_unidades: 20, empaque_cantidad: 10 });
        await waitFor(() => expect(screen.getByLabelText('Contada en')).toHaveValue('caja|20'));
        expect(screen.getByLabelText('Más sueltas')).toHaveValue(3);
        await guardar('Guardar cambios');
        await waitFor(() => expect(enviados[0]).toMatchObject({ cantidad: 203, empaque_unidades: 20, empaque_cantidad: 10 }));
    });

    it('en el despacho compara el total con el stock', async () => {
        sessionStorage.clear();
        const enviados = await abrir('despacho');
        await userEvent.selectOptions(await screen.findByLabelText('Ruta de destino'), 'Norte');
        await userEvent.type(await screen.findByRole('spinbutton', { name: /Leche/ }), '5');
        await userEvent.selectOptions(screen.getByLabelText('Leche: contar en'), 'caja × 24');
        expect(screen.getByText('Stock 100 bolsas · salen 120 · quedarán −20')).toBeInTheDocument();
        await guardar('Registrar despacho');
        await guardar('Registrar');
        await waitFor(() => expect(enviados[0].items).toEqual([{ producto_id: 1, cantidad: 120, empaque_nombre: 'caja', empaque_unidades: 24, empaque_cantidad: 5 }]));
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
