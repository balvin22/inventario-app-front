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
    usuario_id: 2, registrado_en: new Date().toISOString(),
    id: 1, fecha: '2026-01-05T15:00:00Z', producto_id: 1, periodo_id: 1, cantidad: 4, tipo: 'entrada',
    semana_id: null, usuario_nombre: 'Ana Díaz',
};

const rutasBase = (usuario) => ({
    'GET /': {},
    'GET /auth/me': usuario,
    'POST /auth/logout': {},
    'GET /periodos/': [{ id: 1, nombre: 'Enero', fecha_inicio: '2026-01-01T00:00:00', fecha_fin: '2026-01-31T00:00:00' }],
    'GET /rutas/': [],
    'GET /productos/': { data: [PRODUCTO], total: 1, total_pages: 1 },
    'GET /productos/stats': { all: 1, grano: 1, galeria: 0, aseo: 0 },
    'GET /movimientos/': { data: [MOVIMIENTO], total: 1, total_pages: 1 },
    'GET /reportes/dashboard/matrix/global': { resumen: { total: 0, disponible: 0, agotado: 0, negativo: 0 }, headers: [], data: [], pagination: { total: 0, total_pages: 0 } },
});

const abrir = (ruta) => {
    window.history.pushState({}, '', ruta);
    render(<App />);
};

describe('inicio de sesión', () => {
    beforeEach(() => window.history.pushState({}, '', '/'));

    it('sin sesión muestra el formulario y solo despierta al servidor', async () => {
        const peticiones = simularServidor({ 'GET /': {} });
        abrir('/movimientos');
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(peticiones.map((p) => p.clave)).toEqual(['GET /']);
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
        expect(await screen.findByRole('heading', { name: 'Movimientos' })).toBeInTheDocument();
        expect(obtenerToken()).toBe('abc');
    });

    it('envía el token y vuelve al formulario si el servidor lo rechaza', async () => {
        guardarToken('caducado');
        const peticiones = simularServidor({ 'GET /': {}, 'GET /auth/me': () => { throw fallo(401, 'Sesión no válida'); } });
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
        expect(await screen.findByRole('heading', { name: 'Movimientos' })).toBeInTheDocument();
    });

    it('cerrar sesión borra el token', async () => {
        guardarToken('abc');
        simularServidor(rutasBase(ADMIN));
        abrir('/movimientos');
        await userEvent.click((await screen.findAllByTitle('Cerrar sesión'))[0]);
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(obtenerToken()).toBeNull();
    });

    it('se puede salir aunque el servidor no responda', async () => {
        guardarToken('abc');
        const peticiones = simularServidor({ ...rutasBase(ADMIN), 'POST /auth/logout': () => new Promise(() => {}) });
        abrir('/movimientos');
        await userEvent.click((await screen.findAllByTitle('Cerrar sesión'))[0]);
        expect(await screen.findByLabelText('Contraseña')).toBeInTheDocument();
        expect(peticiones.find((p) => p.clave === 'POST /auth/logout').autorizacion).toBe('Bearer abc');
    });

    it('al cambiar de persona no quedan datos de la anterior', async () => {
        guardarToken('abc');
        const peticiones = simularServidor({ ...rutasBase(ADMIN), 'POST /auth/login': { token: 'xyz', usuario: OPERADOR } });
        abrir('/movimientos');
        await screen.findByTitle('Editar');
        await userEvent.click(screen.getAllByTitle('Cerrar sesión')[0]);
        await userEvent.type(await screen.findByLabelText('Usuario'), 'ana');
        await userEvent.type(screen.getByLabelText('Contraseña'), 'clave');
        await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
        await screen.findByTitle('Editar');
        const listados = peticiones.filter((p) => p.clave === 'GET /movimientos/').map((p) => p.autorizacion);
        expect(listados).toEqual(['Bearer abc', 'Bearer xyz']);
    });

    it('puede mostrar la contraseña escrita', async () => {
        simularServidor({ 'GET /': {} });
        abrir('/');
        await userEvent.click(screen.getByRole('button', { name: 'Mostrar clave' }));
        expect(screen.getByLabelText('Contraseña')).toHaveAttribute('type', 'text');
    });
});

describe('acciones según el rol', () => {
    beforeEach(() => guardarToken('abc'));

    it('el crédito aparece al iniciar sesión y dentro', async () => {
        simularServidor(rutasBase(ADMIN));
        abrir('/movimientos');
        await screen.findByTitle('Anular');
        expect(screen.getByText('Desarrollado por Sebastián Balvín')).toBeInTheDocument();
        await userEvent.click(screen.getAllByRole('button', { name: 'Cerrar sesión' })[0]);
        await screen.findByRole('button', { name: 'Entrar' });
        expect(screen.getByText('Desarrollado por Sebastián Balvín')).toBeInTheDocument();
    });

    it('el administrador ve todas las acciones', async () => {
        simularServidor(rutasBase(ADMIN));
        abrir('/movimientos');
        expect(await screen.findByTitle('Anular')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Productos')[0]);
        expect(await screen.findByRole('button', { name: 'Nuevo producto' })).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Configuración')[0]);
        expect(await screen.findByRole('button', { name: 'Nuevo periodo' })).toBeInTheDocument();
    });

    it('el operador registra y edita, pero no anula ni configura', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/movimientos');
        expect(await screen.findByTitle('Editar')).toBeInTheDocument();
        expect(screen.getByText('Registrar movimiento')).toBeInTheDocument();
        expect(screen.queryByTitle('Anular')).not.toBeInTheDocument();
        expect(screen.queryByText('Configuración')).not.toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Productos')[0]);
        expect(await screen.findByText('Arroz')).toBeInTheDocument();
        expect(screen.queryByText('Nuevo producto')).not.toBeInTheDocument();
        expect(screen.queryByTitle('Editar')).not.toBeInTheDocument();
    });

    it('el operador no entra a configuración escribiendo la dirección', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/configuracion');
        await waitFor(() => expect(window.location.pathname).toBe('/'));
        expect(await screen.findByText('Inventario global')).toBeInTheDocument();
    });

    it('la bitácora muestra la hora local y quién registró', async () => {
        simularServidor(rutasBase(OPERADOR));
        abrir('/movimientos');
        expect(await screen.findByText('Registró: Ana Díaz')).toBeInTheDocument();
        expect(screen.getByText(/10:00/)).toBeInTheDocument(); // 15:00 UTC en Bogotá
    });
});
