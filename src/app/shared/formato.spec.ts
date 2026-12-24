import { contar, formatearDia } from './formato';

describe('formatearDia', () => {
  it('escribe una fecha sin hora en español', () => {
    expect(formatearDia('2026-11-01')).toBe('1 nov 2026');
  });

  it('no corre el día por la zona horaria', () => {
    expect(formatearDia('2026-01-01')).toBe('1 ene 2026');
    expect(formatearDia('2026-12-31')).toBe('31 dic 2026');
  });

  it('acepta una fecha con hora y toma solo el día', () => {
    expect(formatearDia('2026-11-12T05:00:37.517290Z')).toBe('12 nov 2026');
  });

  it('sin fecha devuelve un guion y deja pasar lo que no entiende', () => {
    expect(formatearDia('')).toBe('-');
    expect(formatearDia(null)).toBe('-');
    expect(formatearDia('mañana')).toBe('mañana');
  });
});

describe('contar', () => {
  it('usa singular solo con 1', () => {
    expect(contar(1, 'pago aprobado', 'pagos aprobados')).toBe('1 pago aprobado');
    expect(contar(0, 'pago aprobado', 'pagos aprobados')).toBe('0 pagos aprobados');
    expect(contar(7, 'bus activo', 'buses activos')).toBe('7 buses activos');
  });

  it('trata lo que no es número como 0', () => {
    expect(contar(null, 'salida', 'salidas')).toBe('0 salidas');
  });
});

describe('estado de un viaje', () => {
  it('lo escribe para personas', async () => {
    const { etiquetaEstadoViaje } = await import('./formato');
    expect(etiquetaEstadoViaje('EN_CURSO')).toBe('En curso');
    expect(etiquetaEstadoViaje('PROGRAMADO')).toBe('Programado');
    expect(etiquetaEstadoViaje('OTRO')).toBe('OTRO');
    expect(etiquetaEstadoViaje(null)).toBe('-');
  });

  it('elige el color de la etiqueta', async () => {
    const { claseEstadoViaje } = await import('./formato');
    expect(claseEstadoViaje('EN_CURSO')).toBe('');
    expect(claseEstadoViaje('PROGRAMADO')).toBe('is-info');
    expect(claseEstadoViaje('COMPLETADO')).toBe('is-off');
  });
});
