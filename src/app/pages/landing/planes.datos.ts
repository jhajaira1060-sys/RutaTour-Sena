
export type Periodo = 'mensual' | 'trimestral' | 'anual';

export interface Condicion {
  texto: string;
  incluida: boolean;
}
export interface PlanApi {
  id: number;
  nombre: string;
  descripcion: string;
  precio_mensual: number | string;
  precio_trimestral: number | string;
  precio_anual: number | string;
  maximo_agencias: number | null;
  maximo_paquetes: number | null;
  maximo_buses: number | null;
  maximo_administradores: number | null;
}

export interface Plan {
  id: number;
  nombre: string;
  para: string;
  precios: Record<Periodo, number>;
  condiciones: Condicion[];
}

export const PERIODOS: { id: Periodo; nombre: string; unidad: string }[] = [
  { id: 'mensual', nombre: 'Mensual', unidad: 'al mes' },
  { id: 'trimestral', nombre: 'Trimestral', unidad: 'al trimestre' },
  { id: 'anual', nombre: 'Anual', unidad: 'al año' },
];
export function textoTope(cantidad: number | null, uno: string, varios: string, ilimitado: string): string {
  if (cantidad == null) return ilimitado;
  if (cantidad === 1) return uno;
  return varios.replace('{n}', String(cantidad));
}

export function condicionesDe(plan: PlanApi): Condicion[] {
  return [
    { texto: textoTope(plan.maximo_agencias, '1 agencia', 'Hasta {n} agencias', 'Agencias ilimitadas'), incluida: true },
    { texto: textoTope(plan.maximo_paquetes, '1 paquete activo', 'Hasta {n} paquetes activos', 'Paquetes activos ilimitados'), incluida: true },
    { texto: textoTope(plan.maximo_buses, '1 bus', 'Hasta {n} buses', 'Buses ilimitados'), incluida: true },
    {
      texto: textoTope(plan.maximo_administradores, '1 usuario administrador', 'Hasta {n} usuarios administradores', 'Usuarios administradores ilimitados'),
      incluida: true,
    },
  ];
}

export function planDeApi(dato: PlanApi): Plan {
  return {
    id: dato.id,
    nombre: dato.nombre,
    para: dato.descripcion,
    precios: {
      mensual: Number(dato.precio_mensual),
      trimestral: Number(dato.precio_trimestral),
      anual: Number(dato.precio_anual),
    },
    condiciones: condicionesDe(dato),
  };
}

/** Condiciones que aplican a los tres paquetes; se muestran debajo de las tarjetas. */
export const CONDICIONES_GENERALES: string[] = [
  
  'Pago mensual, trimestral (5 % de descuento) o anual',
  'Pago por transferencia o QR, con comprobante.',
  'La implementación se cobra una sola vez, al iniciar.',
  'La agencia debe tener su Registro Nacional de Turismo (RNT) vigente para registrarse.',
  'Los datos de cada agencia están aislados de los de las demás agencias de la plataforma.',
  'Tratamiento de datos según la Ley 1581 de 2012.',
  'Precios en pesos colombianos (COP).',
];

export function precioDe(plan: Plan, periodo: Periodo): number {
  return plan.precios[periodo];
}

/** $149.000: pesos colombianos con punto de miles y sin decimales. */
export function formatoPesos(valor: number): string {
  return '$' + Math.round(valor).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function notaPeriodo(periodo: Periodo): string {
  if (periodo === 'trimestral') return 'Incluye 5 % de descuento';
  if (periodo === 'anual') return 'Incluye 2 meses gratis';
  return '';
}


