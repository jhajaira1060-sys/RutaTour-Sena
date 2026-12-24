import { conductoresReducer, estadoInicialConductores, ConductoresState } from './conductores.reducer';
import * as acciones from './conductores.actions';
import * as sel from './conductores.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';
import { estaSuspendido, iniciales } from '../../pages/conductores/conductores.modelos';

const conductor = (id: number, nombre: string, activo = true) => ({
  id, nombre_completo: nombre, agencia_id: 1, rol_id: 3, tipo_documento: 'CC',
  numero_documento: `100${id}`, correo: `c${id}@x.co`, telefono: '300', activo
});

function estado(busqueda = '', pagina = 1) {
  const conductores: ConductoresState = {
    ...estadoInicialConductores,
    conductores: Array.from({ length: 13 }, (_, i) => conductor(i + 1, `Conductor ${i + 1}`)).concat([conductor(50, 'José Pérez', false)]),
    buses: [{ id: 9, placa: 'ABC123', agencia_id: 1, marca: 'Chevrolet', modelo: '2020' }],
    asignaciones: [{ id: 1, bus_id: 9, conductor_id: 50, placa: 'ABC123' }],
    viajes: [
      { id: 1, bus_id: 9, estado: 'PROGRAMADO' },
      { id: 2, bus_id: 9, estado: 'COMPLETADO' }
    ]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, conductores };
}

describe('store de conductores', () => {
  it('un error de acción no borra la lista', () => {
    const base = { ...estadoInicialConductores, conductores: [conductor(1, 'A')] };
    const e = conductoresReducer(base, acciones.accionConductorError({ mensaje: 'fallo' }));
    expect(e.conductores.length).toBe(1);
    expect(e.errorAccion).toBe('fallo');
  });

  it('pagina de 12 en 12', () => {
    expect(sel.selectConductoresDePagina(estado()).length).toBe(12);
    expect(sel.selectConductoresDePagina(estado('', 2)).length).toBe(2);
  });

  it('busca por nombre sin tildes, bus y estado', () => {
    expect(sel.selectConductoresFiltrados(estado(' JOSE perez ')).length).toBe(1);
    expect(sel.selectConductoresFiltrados(estado('abc123')).length).toBe(1);
    expect(sel.selectConductoresFiltrados(estado('suspendido')).length).toBe(1);
    expect(sel.selectConductoresFiltrados(estado('zzz')).length).toBe(0);
  });

  it('el conductor hereda solo los viajes pendientes de su bus', () => {
    const pendientes = sel.selectViajesPendientesPorConductor(estado());
    expect(pendientes[50].length).toBe(1);
    expect(pendientes[1]).toBeUndefined();
  });

  it('modelos: suspendido e iniciales', () => {
    expect(estaSuspendido(conductor(1, 'A', false))).toBe(true);
    expect(iniciales('juan  carlos araujo')).toBe('JC');
  });
});
