import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import MovimientosTable from '../components/movimientos/MovimientosTable';
import ProductTable from '../components/productos/ProductTable';

describe.each([
    ['movimientos', (props) => <MovimientosTable movimientos={[]} {...props} />],
    ['productos', (props) => <ProductTable productos={[]} {...props} />],
])('paginación de %s', (_, tabla) => {
    it('sin resultados no permite avanzar', () => {
        const { container } = render(tabla({ page: 1, totalPages: 0, loading: false }));
        expect(screen.getByRole('button', { name: /Siguiente/ })).toBeDisabled();
        expect(container).toHaveTextContent('Página 1 de 1');
    });

    it('permite avanzar si quedan páginas', () => {
        render(tabla({ page: 1, totalPages: 2, loading: false }));
        expect(screen.getByRole('button', { name: /Siguiente/ })).toBeEnabled();
        expect(screen.getByRole('button', { name: /Anterior/ })).toBeDisabled();
    });
});
