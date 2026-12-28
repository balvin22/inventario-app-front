import { createContext, useContext } from 'react';

export const ConfirmarContext = createContext(null);

/** Devuelve confirmar({ titulo, detalle, accion, positiva }) → promesa con true o false. */
export const useConfirmar = () => useContext(ConfirmarContext);
