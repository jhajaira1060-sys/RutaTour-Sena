import { hotelesReducer, estadoInicialHoteles, HotelesState } from './hoteles.reducer';
import * as acciones from './hoteles.actions';
import * as sel from './hoteles.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';

const hotel = (id: number, nombre: string, destino_id = 1) => ({
  id, nombre, destino_id, direccion: `Calle ${id}`, telefono: '300', descripcion: 'Con desayuno'
});

function estado(busqueda = '', pagina = 1) {
  const hoteles: HotelesState = {
    ...estadoInicialHoteles,
    hoteles: Array.from({ length: 13 }, (_, i) => hotel(i + 1, `Hotel ${i + 1}`)).concat([hotel(50, 'Hostal Café', 2)]),
    destinos: [{ id: 1, nombre: 'Salento' }, { id: 2, nombre: 'Cartagena' }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, hoteles };
}

describe('store de hoteles', () => {
  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialHoteles, hoteles: [hotel(1, 'A')] };
    const e = hotelesReducer(base, acciones.accionHotelError({ mensaje: 'fallo' }));
    expect(e.hoteles.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectHotelesDePagina(estado()).length).toBe(12);
    expect(sel.selectHotelesDePagina(estado('', 2)).length).toBe(2);
  });

  it('busca por nombre, destino y descripción sin tildes ni mayúsculas', () => {
    expect(sel.selectHotelesFiltrados(estado(' CAFE ')).length).toBe(1);
    expect(sel.selectHotelesFiltrados(estado('cartagena')).length).toBe(1);
    expect(sel.selectHotelesFiltrados(estado('salento')).length).toBe(13);
    expect(sel.selectHotelesFiltrados(estado('zzz')).length).toBe(0);
  });
});
