import { numerosDePagina, paginar, totalDePaginas } from './paginador';

describe('paginador', () => {
  it('totalDePaginas: 12 por página y mínimo 1', () => {
    expect(totalDePaginas(0)).toBe(1);
    expect(totalDePaginas(12)).toBe(1);
    expect(totalDePaginas(13)).toBe(2);
    expect(totalDePaginas(40)).toBe(4);
  });

  it('paginar devuelve solo los elementos de la página', () => {
    const items = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(paginar(items, 1)).toHaveLength(12);
    expect(paginar(items, 3)).toEqual([25, 26, 27, 28, 29, 30]);
    // una página fuera de rango se corrige a la última
    expect(paginar(items, 99)).toEqual([25, 26, 27, 28, 29, 30]);
    expect(paginar([], 1)).toEqual([]);
  });

  it('numerosDePagina: pocos números se muestran todos', () => {
    expect(numerosDePagina(1, 1)).toEqual([1]);
    expect(numerosDePagina(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('numerosDePagina: muchos números usan puntos suspensivos', () => {
    expect(numerosDePagina(1, 10)).toEqual([1, 2, '...', 10]);
    expect(numerosDePagina(5, 10)).toEqual([1, '...', 4, 5, 6, '...', 10]);
    expect(numerosDePagina(10, 10)).toEqual([1, '...', 9, 10]);
  });
});
