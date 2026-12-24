import { TablaAgencias } from './tabla-agencias';
import { AgenciaResumenSuper } from '../dashboard-super.service';

const fila = (id: number, ingresos: string, buses: number): AgenciaResumenSuper => ({
  id,
  nombre: `Agencia ${id}`,
  correo: 'a@a.co',
  activo: true,
  buses,
  conductores: 1,
  paquetes: 2,
  viajes_mes: 3,
  reservas: 4,
  ingresos_aprobados: ingresos
});

describe('TablaAgencias', () => {
  it('suma cada columna, también los ingresos que llegan como texto', () => {
    const tabla = new TablaAgencias();
    tabla.agencias = [fila(1, '150000.50', 2), fila(2, '49999.50', 3)];

    expect(tabla.total('buses')).toBe(5);
    expect(tabla.total('reservas')).toBe(8);
    expect(tabla.total('ingresos_aprobados')).toBe(200000);
  });

  it('sin agencias los totales son 0', () => {
    expect(new TablaAgencias().total('ingresos_aprobados')).toBe(0);
  });
});
