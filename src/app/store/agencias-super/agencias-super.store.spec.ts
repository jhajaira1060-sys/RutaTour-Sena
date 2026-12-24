import { agenciasSuperReducer, estadoInicialAgencias, AgenciasSuperState } from './agencias-super.reducer';
import * as acciones from './agencias-super.actions';
import * as sel from './agencias-super.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';

const agencia = (id: number, nombre: string, extra = {}) => ({
  id, nombre, nit: `900${id}`, direccion: `Calle ${id}`, telefono: '300', correo: `a${id}@x.co`, ...extra
});

function estado(busqueda = '', pagina = 1) {
  const agenciasSuper: AgenciasSuperState = {
    ...estadoInicialAgencias,
    agencias: [...Array.from({ length: 13 }, (_, i) => agencia(i + 1, `Agencia ${i + 1}`)), agencia(50, 'Ñandú Viajes', { direccion: 'Carrera Séptima' })]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, agenciasSuper };
}

describe('store de agencias (súper admin)', () => {
  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialAgencias, agencias: [agencia(1, 'A')] };
    const e = agenciasSuperReducer(base, acciones.accionAgenciaError({ mensaje: 'fallo' }));
    expect(e.agencias.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectAgenciasDePagina(estado()).length).toBe(12);
    expect(sel.selectAgenciasDePagina(estado('', 2)).length).toBe(2);
  });

  it('busca por nombre, NIT, correo y dirección sin tildes ni mayúsculas', () => {
    expect(sel.selectAgenciasFiltradas(estado(' NANDU ')).length).toBe(1);
    expect(sel.selectAgenciasFiltradas(estado('septima')).length).toBe(1);
    expect(sel.selectAgenciasFiltradas(estado('9003')).length).toBe(1);
    expect(sel.selectAgenciasFiltradas(estado('a3@x.co')).length).toBe(1);
    expect(sel.selectAgenciasFiltradas(estado('zzz')).length).toBe(0);
  });
});
