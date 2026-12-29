import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CambiarPassword from '../components/CambiarPassword';
import Historial from '../components/configuracion/Historial';
import ProductForm from '../components/productos/ProductForm';
import ResumenStock from '../components/dashboard/ResumenStock';
import { AuthContext } from '../context/AuthContext';
import { dibujar, fallo, simularServidor } from './servidorFalso';

describe('historial', () => {
    const base = { fecha: '2026-01-05T15:00:00Z', entidad_id: 7, usuario_nombre: 'Ana Díaz' };
    const abrir = (cambios) => {
        simularServidor({
            'GET /productos/': { data: [{ id: 1, nombre: 'Arroz' }] },
            'GET /periodos/': [{ id: 1, nombre: 'Enero' }, { id: 2, nombre: 'Febrero' }],
            'GET /historial/': { data: cambios, total: cambios.length, total_pages: 1 },
        });
        dibujar(<Historial />);
    };

    it('de una edición muestra solo lo que cambió, con nombres legibles', async () => {
        abrir([{ ...base, id: 1, accion: 'editar', entidad: 'movimiento', titulo: 'Arroz', antes: { cantidad: 5, periodo_id: 1, ruta_nombre: 'Norte' }, despues: { cantidad: 7, periodo_id: 2 } }]);
        const fila = await screen.findByRole('listitem');
        await waitFor(() => expect(fila).toHaveTextContent('Periodo:antes Enero → ahora Febrero'));
        expect(fila).toHaveTextContent('Cantidad:antes 5 → ahora 7');
        expect(fila).not.toHaveTextContent('Norte');
        expect(fila).toHaveTextContent('Ana Díaz');
    });

    it('de un borrado muestra cómo era, y una anulación enseña su motivo', async () => {
        abrir([
            { ...base, id: 2, accion: 'eliminar', entidad: 'movimiento', titulo: 'Arroz', antes: { cantidad: 5, tipo: 'salida', ruta_nombre: 'Norte', nota_terceros: null }, despues: null },
            { ...base, id: 1, accion: 'editar', entidad: 'ruta', titulo: 'Sur', antes: { activa: true }, despues: { activa: false } },
            { ...base, id: 3, accion: 'anular', entidad: 'movimiento', titulo: 'Sal', antes: { motivo_anulacion: null }, despues: { motivo_anulacion: 'Repetido' } },
        ]);
        const [movimiento, ruta, anulado] = await screen.findAllByRole('listitem');
        expect(movimiento).toHaveTextContent('Eliminó');
        expect(movimiento).toHaveTextContent('Ruta:Norte');
        expect(movimiento).not.toHaveTextContent('Tercero');
        expect(ruta).toHaveTextContent('DesactivóSur');
        expect(anulado).toHaveTextContent('Motivo:Repetido');
    });
});

describe('cambiar contraseña', () => {
    const abrir = (respuesta) => {
        const peticiones = simularServidor({ 'POST /auth/cambiar-password': respuesta });
        const alCerrar = vi.fn();
        dibujar(<AuthContext.Provider value={{ usuario: { usuario: 'ana' } }}><CambiarPassword onClose={alCerrar} /></AuthContext.Provider>);
        return { peticiones, alCerrar };
    };
    const rellenar = async (actual, nueva, repetida) => {
        await userEvent.type(screen.getByLabelText('Contraseña actual'), actual);
        await userEvent.type(screen.getByLabelText('Contraseña nueva'), nueva);
        await userEvent.type(screen.getByLabelText('Repite la contraseña nueva'), repetida);
        await userEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    };

    it('no envía nada si las nuevas no coinciden', async () => {
        const { peticiones } = abrir({});
        await rellenar('vieja-123', 'nueva-1234', 'nueva-9999');
        expect(screen.getByRole('status')).toHaveTextContent('no coinciden');
        expect(peticiones).toHaveLength(0);
    });

    it('envía la actual y la nueva, y se cierra', async () => {
        const { peticiones, alCerrar } = abrir({});
        await rellenar('vieja-123', 'nueva-1234', 'nueva-1234');
        await waitFor(() => expect(alCerrar).toHaveBeenCalled());
        expect(peticiones[0].cuerpo).toEqual({ actual: 'vieja-123', nueva: 'nueva-1234' });
    });

    it('si la actual es incorrecta, sigue abierta', async () => {
        const { peticiones, alCerrar } = abrir(() => { throw fallo(400, 'La contraseña actual no es correcta'); });
        await rellenar('mala', 'nueva-1234', 'nueva-1234');
        await waitFor(() => expect(peticiones).toHaveLength(1));
        expect(alCerrar).not.toHaveBeenCalled();
    });
});

describe('stock mínimo', () => {
    it('al editar un producto no convierte lo vacío en otro valor', async () => {
        const peticiones = simularServidor({ 'PUT /productos/3': {} });
        const alCerrar = vi.fn();
        dibujar(<ProductForm producto={{ id: 3, nombre: 'Sal ', categoria: 'grano', descripcion: null, unidad: null, stock_minimo: null }} onClose={alCerrar} />);
        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Se cuenta por' }), 'libra');
        await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
        await waitFor(() => expect(alCerrar).toHaveBeenCalled());
        expect(peticiones[0].cuerpo).toEqual({ nombre: 'Sal ', categoria: 'grano', descripcion: null, unidad: 'libra', stock_minimo: null, contenido: null, contenido_medida: null, empaques: [] });
    });

    it('«Por agotarse» solo aparece cuando hay algo que avisar', () => {
        const resumen = { total: 3, disponible: 2, bajo: 0, agotado: 1, negativo: 0 };
        const { rerender } = dibujar(<ResumenStock resumen={resumen} estado="" onEstado={() => {}} />);
        expect(screen.queryByText('Por agotarse')).not.toBeInTheDocument();
        rerender(<ResumenStock resumen={{ ...resumen, bajo: 1 }} estado="" onEstado={() => {}} />);
        expect(screen.getByRole('button', { name: /Por agotarse/ })).toBeInTheDocument();
    });
});
