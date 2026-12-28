import { Component } from 'react';

/** Evita la pantalla en blanco si algo falla al dibujar. */
export default class LimiteError extends Component {
    state = { fallo: false };

    static getDerivedStateFromError() {
        return { fallo: true };
    }

    render() {
        if (!this.state.fallo) return this.props.children;
        return (
            <div role="alert" className="min-h-[60vh] flex flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-lg font-semibold">Algo salió mal al mostrar esta página</p>
                <button type="button" className="btn btn-primario" onClick={() => window.location.reload()}>Recargar</button>
            </div>
        );
    }
}
