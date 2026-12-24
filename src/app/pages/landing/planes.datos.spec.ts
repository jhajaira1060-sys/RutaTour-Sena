import { PlanApi, condicionesDe, formatoPesos, notaPeriodo, planDeApi, precioDe, textoTope } from './planes.datos';

const basico: PlanApi = {
  id: 1,
  nombre: 'Básico',
  descripcion: 'Para la agencia pequeña que empieza',
  precio_mensual: '149000.00',
  precio_trimestral: '424000.00',
  precio_anual: '1490000.00',
  maximo_agencias: 1,
  maximo_paquetes: 10,
  maximo_buses: 5,
  maximo_administradores: 1,
};

describe('planes de la landing', () => {
  it('traduce un tope, el uno y el ilimitado', () => {
    expect(textoTope(1, '1 agencia', 'Hasta {n} agencias', 'Agencias ilimitadas')).toBe('1 agencia');
    expect(textoTope(10, '1 paquete', 'Hasta {n} paquetes', 'Ilimitados')).toBe('Hasta 10 paquetes');
    expect(textoTope(null, '1 bus', 'Hasta {n} buses', 'Buses ilimitados')).toBe('Buses ilimitados');
  });

  it('arma las cuatro líneas del plan', () => {
    expect(condicionesDe(basico).map((c) => c.texto)).toEqual([
      '1 agencia',
      'Hasta 10 paquetes activos',
      'Hasta 5 buses',
      '1 usuario administrador',
    ]);
  });

  it('convierte el GET en la tarjeta, con los precios en número', () => {
    const plan = planDeApi({ ...basico, maximo_buses: null });
    expect(plan.para).toBe('Para la agencia pequeña que empieza');
    expect(precioDe(plan, 'mensual')).toBe(149000);
    expect(precioDe(plan, 'anual')).toBe(1490000);
    expect(plan.condiciones[2].texto).toBe('Buses ilimitados');
  });

  it('escribe los pesos con punto de miles', () => {
    expect(formatoPesos(149000)).toBe('$149.000');
    expect(formatoPesos(2250000)).toBe('$2.250.000');
  });

  it('explica el descuento de cada periodo', () => {
    expect(notaPeriodo('mensual')).toBe('');
    expect(notaPeriodo('trimestral')).toContain('5 %');
    expect(notaPeriodo('anual')).toContain('2 meses gratis');
  });
});
