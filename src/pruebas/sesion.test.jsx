import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { guardarToken, obtenerToken } from '../api/axios';
import { fallo, simularServidor } from './servidorFalso';

const ADMIN = { id: 1, usuario: 'admin', nombre: 'Administradora', rol: 'admin', activo: true };
const OPERADOR = { id: 2, usuario: 'ana', nombre: 'Ana Díaz', rol: 'operador', activo: true };
const PRODUCTO = { id: 1, nombre: 'Arroz', categoria: 'grano', descripcion: '' };
const MOVIMIENTO = {
    id: 1, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 4, tipo: 'entrada',
    semana_id: null, usuario_nombre: 'Ana Díaz',
};

const rutasBase = (usuario) => ({
    'GET /auth/me': usuario,
    'POST /auth/logout': {},
    'GET /periodos/': [{ id: 1, nombre: 'Enero', fecha_inicio: '2026-01-01T00:00:00', fecha_fin: '2026-01-31T00:00:00' }],
    'GET /rutas/': [],
    'GET /productos/': { data: [PRODUCTO], total: 1, total_pages: 1 },
    'GET /productos/stats': { all: 1, grano: 1, galeria: 0, aseo: 0 },
    'GET /movimientos/': { data: [MOVIMIENTO], total: 1, total_pages: 1 },
    'GET /reportes/dashboard/matrix/global': { headers: [], data: [], pagination: { total: 0, total_pages: 0 } },
});

const abrir = (ruta) => {
    window.history.pushState({}, '', ruta);
    render(<App />);
};

describe('inicio de sesión', () => {
    beforeEach(() => window.history.pushState({}, '', '/'));

    it('sin sesión muestra el formulario y no pide datos', async () => {
        const peticiones = simularServidor({});
        abrir('/movimientos');
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(peticiones).toEqual([]);
    });

    it('muestra el error del servidor y permite reintentar', async () => {
        simularServidor({
            ...rutasBase(ADMIN),
            'POST /auth/login': ({ cuerpo }) => {
                if (cuerpo.password !== 'correcta') throw fallo(401, 'Usuario o contraseña incorrectos');
                return { token: 'abc', usuario: ADMIN };
            },
        });
        abrir('/movimientos');
        await userEvent.type(screen.getByLabelText('Usuario'), 'admin');
        await userEvent.type(screen.getByLabelText('Contraseña'), 'mala');
        await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('incorrectos');

        await userEvent.clear(screen.getByLabelText('Contraseña'));
        await userEvent.type(screen.getByLabelText('Contraseña'), 'correcta');
        await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
        expect(await screen.findByText('Bitácora')).toBeInTheDocument();
        expect(obtenerToken()).toBe('abc');
    });

    it('envía el token y vuelve al formulario si el servidor lo rechaza', async () => {
        guardarToken('caducado');
        const peticiones = simularServidor({ 'GET /auth/me': () => { throw fallo(401, 'Sesión no válida'); } });
        abrir('/');
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(peticiones[0].autorizacion).toBe('Bearer caducado');
        expect(obtenerToken()).toBeNull();
    });

    it('un fallo del servidor no cierra la sesión', async () => {
        guardarToken('abc');
        let caido = true;
        simularServidor({
            ...rutasBase(ADMIN),
            'GET /auth/me': () => { if (caido) throw fallo(503, 'Iniciando'); return ADMIN; },
        });
        abrir('/movimientos');
        const reintentar = await screen.findByRole('button', { name: 'Reintentar' });
        expect(obtenerToken()).toBe('abc');
        caido = false;
        await userEvent.click(reintentar);
        expect(await screen.findByText('Bitácora')).toBeInTheDocument();
    });

    it('cerrar sesión borra el token', async () => {
        guardarToken('abc');
        simularServidor(rutasBase(ADMIN));
        abrir('/movimientos');
        await userEvent.click(await screen.findByTitle('Cerrar sesión'));
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(obtenerToken()).toBeNull();
    });
});

describe('acciones según el rol', () => {
    beforeEach(() => guardarToken('abc'));

    it('el administrador ve todas las acciones', async () => {
        simularServidor(rutasBase(ADMIN));
        abrir('/movimientos');
        expect(await screen.findByTitle('Eliminar')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Productos'));
        expect(await screen.findByText('Nuevo Producto')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Configuración'));
        expect(await screen.findByText('Ciclos de Tiempo')).toBeInTheDocument();
    });

    it('el operador registra y edita, pero no borra ni configura', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/movimientos');
        expect(await screen.findByTitle('Editar')).toBeInTheDocument();
        expect(screen.getByText('Registrar Movimiento')).toBeInTheDocument();
        expect(screen.queryByTitle('Eliminar')).not.toBeInTheDocument();
        expect(screen.queryByText('Configuración')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Productos'));
        expect(await screen.findByText('Arroz')).toBeInTheDocument();
        expect(screen.queryByText('Nuevo Producto')).not.toBeInTheDocument();
        expect(screen.queryByTitle('Editar')).not.toBeInTheDocument();
    });

    it('el operador no entra a configuración escribiendo la dirección', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/configuracion');
        await waitFor(() => expect(window.location.pathname).toBe('/'));
        expect(await screen.findByText('Inventario Global')).toBeInTheDocument();
    });

    it('la bitácora muestra la hora local y quién registró', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/movimientos');
        expect(await screen.findByText('Registró: Ana Díaz')).toBeInTheDocument();
        expect(screen.getByText(/10:00/)).toBeInTheDocument(); // 15:00 UTC en Bogotá
    });
});
