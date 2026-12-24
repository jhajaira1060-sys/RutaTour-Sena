import { buscar, cambiarModulo, irAPagina } from './ui.actions';
import { estadoInicialUi, uiReducer } from './ui.reducer';
import { coincide, normalizarTexto, selectBusquedaNormalizada } from './ui.selectors';

describe('uiReducer', () => {
  it('buscar guarda el texto y vuelve a la página 1', () => {
    const conPagina = uiReducer(estadoInicialUi, irAPagina({ pagina: 3 }));
    const estado = uiReducer(conPagina, buscar({ texto: 'san ' }));
    expect(estado.busqueda).toBe('san ');
    expect(estado.pagina).toBe(1);
  });

  it('cambiarModulo limpia la búsqueda y la página', () => {
    let estado = uiReducer(estadoInicialUi, cambiarModulo({ modulo: 'paquetes' }));
    estado = uiReducer(estado, buscar({ texto: 'playa' }));
    estado = uiReducer(estado, irAPagina({ pagina: 2 }));
    estado = uiReducer(estado, cambiarModulo({ modulo: 'buses' }));
    expect(estado).toEqual({ modulo: 'buses', busqueda: '', pagina: 1 });
  });

  it('cambiarModulo al mismo módulo conserva la búsqueda (lista -> detalle -> lista)', () => {
    let estado = uiReducer(estadoInicialUi, cambiarModulo({ modulo: 'paquetes' }));
    estado = uiReducer(estado, buscar({ texto: 'playa' }));
    const despues = uiReducer(estado, cambiarModulo({ modulo: 'paquetes' }));
    expect(despues.busqueda).toBe('playa');
  });

  it('irAPagina nunca baja de 1', () => {
    expect(uiReducer(estadoInicialUi, irAPagina({ pagina: 0 })).pagina).toBe(1);
    expect(uiReducer(estadoInicialUi, irAPagina({ pagina: -4 })).pagina).toBe(1);
    expect(uiReducer(estadoInicialUi, irAPagina({ pagina: 5 })).pagina).toBe(5);
  });
});

describe('selectores y utilidades de búsqueda', () => {
  it('normalizarTexto quita espacios, mayúsculas y tildes', () => {
    expect(normalizarTexto('  Bogotá  ')).toBe('bogota');
    expect(normalizarTexto(null)).toBe('');
  });

  it('selectBusquedaNormalizada usa el texto normalizado', () => {
    const estado = { ui: { modulo: 'hoteles', busqueda: '  Hotel CENTRAL ', pagina: 1 } };
    expect(selectBusquedaNormalizada(estado)).toBe('hotel central');
  });

  it('coincide: búsqueda vacía coincide con todo y busca en varios campos', () => {
    expect(coincide('', 'cualquier cosa')).toBe(true);
    expect(coincide('abc', 'xyz', 'ABC-123')).toBe(true);
    expect(coincide('abc', 'xyz', null, 5)).toBe(false);
  });
});
