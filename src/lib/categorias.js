import { Package, SprayCan, Carrot, Wheat } from 'lucide-react';

export const CATEGORIAS = {
    grano: { nombre: 'Grano', icono: Wheat, color: 'bg-amber-100 text-amber-800' },
    galeria: { nombre: 'Galería', icono: Carrot, color: 'bg-lime-100 text-lime-800' },
    aseo: { nombre: 'Aseo', icono: SprayCan, color: 'bg-sky-100 text-sky-800' },
};

export const datosCategoria = (id) => CATEGORIAS[id] ?? { nombre: id, icono: Package, color: 'bg-stone-100 text-stone-700' };
