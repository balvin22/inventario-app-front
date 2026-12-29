import { createContext, useContext } from 'react';

export const ConfirmarContext = createContext(null);

/**
 * Devuelve confirmar({ titulo, detalle, accion, positiva, consecuencias, irreversible, pideMotivo }) → promesa con true o false.
 * consecuencias: lista de lo que va a pasar. Si es irreversible, hay que marcar que se entendió.
 * Con pideMotivo, al aceptar devuelve el motivo escrito.
 */
export const useConfirmar = () => useContext(ConfirmarContext);
