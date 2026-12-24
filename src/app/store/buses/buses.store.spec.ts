import { busesReducer, estadoInicialBuses, BusesState } from './buses.reducer';
import * as acciones from './buses.actions';
import * as sel from './buses.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';

const bus = (id: number, placa: string, estado = 'activo', marca = 'Chevrolet') => ({
  id, placa, estado, marca, modelo: '2020', agencia_id: 1, tipo_bus_id: 1, fecha_registro: '2026-01-01'
});

function estado(busqueda = '', pagina = 1) {
  const buses: BusesState = {
    ...estadoInicialBuses,
    buses: Array.from({ length: 14 }, (_, i) => bus(i + 1, `ABC${100 + i}`)).concat([bus(50, 'XYZ999', 'inactivo', 'Mercedes')]),
    tiposBus: [{ id: 1, nombre: 'Microbús', capacidad: 20 }]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, buses };
}

describe('store de buses', () => {
  it('cargar pone cargando y limpia errores', () => {
    const e = busesReducer({ ...estadoInicialBuses, errorCarga: 'x' }, acciones.cargarBuses());
    expect(e.cargando).toBe(true);
    expect(e.errorCarga).toBe('');
  });

  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialBuses, buses: [bus(1, 'A')] };
    const e = busesReducer(base, acciones.accionBusError({ mensaje: 'fallo' }));
    expect(e.buses.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectBusesDePagina(estado()).length).toBe(12);
    expect(sel.selectBusesDePagina(estado('', 2)).length).toBe(3);
  });

  it('busca por placa, marca, estado y tipo ignorando mayúsculas y tildes', () => {
    expect(sel.selectBusesFiltrados(estado(' xyz999 ')).length).toBe(1);
    expect(sel.selectBusesFiltrados(estado('MERCEDES')).length).toBe(1);
    expect(sel.selectBusesFiltrados(estado('inactivo')).length).toBe(1);
    expect(sel.selectBusesFiltrados(estado('microbus')).length).toBe(15);
    expect(sel.selectBusesFiltrados(estado('zzz')).length).toBe(0);
  });
});
