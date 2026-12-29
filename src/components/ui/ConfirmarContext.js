import { createContext, useContext } from 'react';

export const ConfirmarContext = createContext(null);

/**
 * Devuelve confirmar({ titulo, detalle, accion, positiva, consecuencias, irreversible }) → promesa con true o false.
 * consecuencias: lista de lo que va a pasar. Si es irreversible, hay que marcar que se entendió.
 */
export const useConfirmar = () => useContext(ConfirmarContext);
