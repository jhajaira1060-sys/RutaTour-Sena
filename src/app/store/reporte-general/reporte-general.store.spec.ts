import { reporteGeneralReducer, estadoInicialReporteGeneral } from './reporte-general.reducer';
import * as acciones from './reporte-general.actions';
import * as sel from './reporte-general.selectors';
import { FilaReporte, ReporteGeneral, fechaIso, rangoDelMes } from '../../pages/reporte-general/reporte-general.modelos';

const fila = (agencia_id: number, total: string): FilaReporte => ({
  agencia_id, agencia: `Agencia ${agencia_id}`, activo: true,
  ventas: { pagos_aprobados: 1, total },
  ocupacion: { viajes: 1, sillas_ofrecidas: 10, sillas_reservadas: 5, porcentaje: 50 },
  operacion: { viajes_programados: 1, viajes_en_curso: 0, viajes_completados: 0, novedades: 0, novedades_atendidas: 0,
    incidentes_graves: 0, buses_activos: 1, conductores: 1 }
});

const reporte: ReporteGeneral = {
  desde: '2026-11-01', hasta: '2026-11-07',
  agencias: [fila(1, '50.00'), fila(2, '1200.00'), fila(3, '300.00')],
  totales: { agencias: 3, ventas: { pagos_aprobados: 3, total: '1550.00' },
    ocupacion: { viajes: 3, sillas_ofrecidas: 30, sillas_reservadas: 15, porcentaje: 50 },
    operacion: fila(0, '0').operacion }
};

describe('store de reporte general (RUT-85)', () => {
  it('el rango por defecto va del día 1 del mes a hoy', () => {
    expect(rangoDelMes(new Date(2026, 10, 7))).toEqual({ desde: '2026-11-01', hasta: '2026-11-07' });
    expect(fechaIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('guarda el rango pedido, conserva el reporte anterior mientras carga y luego lo reemplaza', () => {
    const conReporte = reporteGeneralReducer(estadoInicialReporteGeneral, acciones.generarReporteOk({ reporte }));
    const cargando = reporteGeneralReducer(conReporte, acciones.generarReporte({ desde: '2026-10-01', hasta: '2026-10-31' }));
    expect([cargando.desde, cargando.hasta, cargando.cargando]).toEqual(['2026-10-01', '2026-10-31', true]);
    expect(cargando.reporte).toBe(reporte);
  });

  it('muestra el error del backend (por ejemplo 403 o fechas inválidas)', () => {
    const s = reporteGeneralReducer(estadoInicialReporteGeneral, acciones.generarReporteError({ mensaje: 'La fecha inicial no puede ser posterior a la final' }));
    expect(s.error).toBe('La fecha inicial no puede ser posterior a la final');
    expect(s.cargando).toBe(false);
  });

  it('ordena las agencias de la que más vendió a la que menos', () => {
    const estado = { reporteGeneral: { ...estadoInicialReporteGeneral, reporte } };
    expect(sel.selectFilasReporte(estado).map((f) => f.agencia_id)).toEqual([2, 3, 1]);
    expect(sel.selectFilasReporte({ reporteGeneral: estadoInicialReporteGeneral })).toEqual([]);
  });
});
