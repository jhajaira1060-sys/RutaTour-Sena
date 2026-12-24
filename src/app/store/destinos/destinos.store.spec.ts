import { destinosReducer, estadoInicialDestinos, DestinosState } from './destinos.reducer';
import * as acciones from './destinos.actions';
import * as sel from './destinos.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';
import { fotoDestino } from '../../pages/destinos/destinos.modelos';

const destino = (id: number, nombre: string, departamento = 'Quindío') => ({ id, nombre, departamento, descripcion: 'Bonito lugar' });

function estado(busqueda = '', pagina = 1) {
  const destinos: DestinosState = {
    ...estadoInicialDestinos,
    destinos: Array.from({ length: 13 }, (_, i) => destino(i + 1, `Destino ${i + 1}`)).concat([destino(50, 'Medellín', 'Antioquia')]),
    hoteles: [{ id: 1, nombre: 'Hotel Plaza', destino_id: 50, direccion: 'x', telefono: '1', descripcion: '' }],
    imagenes: [{ id: 1, url_img: '/media/m.jpg', destino_id: 50 }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, destinos };
}

describe('store de destinos', () => {
  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialDestinos, destinos: [destino(1, 'A')] };
    const e = destinosReducer(base, acciones.accionDestinoError({ mensaje: 'fallo' }));
    expect(e.destinos.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectDestinosDePagina(estado()).length).toBe(12);
    expect(sel.selectDestinosDePagina(estado('', 2)).length).toBe(2);
  });

  it('busca por nombre sin tildes, departamento y hotel', () => {
    expect(sel.selectDestinosFiltrados(estado(' MEDELLIN ')).length).toBe(1);
    expect(sel.selectDestinosFiltrados(estado('antioquia')).length).toBe(1);
    expect(sel.selectDestinosFiltrados(estado('plaza')).length).toBe(1);
    expect(sel.selectDestinosFiltrados(estado('zzz')).length).toBe(0);
  });

  it('la foto sale del destino o, si no tiene, de /imagen/', () => {
    const s = estado();
    expect(fotoDestino(destino(50, 'M'), s.destinos.imagenes)).toContain('/media/m.jpg');
    expect(fotoDestino({ ...destino(1, 'A'), imagen: '/media/propia.jpg' }, s.destinos.imagenes)).toContain('propia.jpg');
    expect(fotoDestino(destino(2, 'B'), s.destinos.imagenes)).toBe('');
  });
});
