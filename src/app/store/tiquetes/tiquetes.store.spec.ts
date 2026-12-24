import { tiquetesReducer, estadoInicialTiquetes, TiquetesState } from './tiquetes.reducer';
import * as acciones from './tiquetes.actions';
import * as sel from './tiquetes.selectors';
import { estadoInicialUi } from '../ui/ui.reducer';
import { Pago } from '../../pages/tiquetes/tiquetes.modelos';

const pago = (id: number, estado: string, cliente = 'María Gómez', paquete = 'Eje Cafetero', reserva_id = id): Pago => ({
  id, precio: 100000 * id, reserva_id, fecha_pago: '2026-10-01T10:00:00Z',
  referencia: `REF-${id}`, comprobante: null, estado, motivo_rechazo: '',
  cliente, correo: '', paquete, codigo: `RT-${id}-AB`
});

function estado(busqueda = '', filtro = 'todos', pagina = 1, viajeId: number | null = null) {
  const tiquetes: TiquetesState = {
    ...estadoInicialTiquetes,
    filtroEstado: filtro,
    filtroViaje: viajeId,
    pagos: [
      ...Array.from({ length: 13 }, (_, i) => pago(i + 1, 'pendiente')),
      pago(20, 'aprobado', 'José Ñandú', 'Cartagena Histórica'),
      pago(21, 'rechazado', 'José Ñandú'),
      pago(22, 'aprobado', 'Ana Ruiz', 'Eje Cafetero', 999)
    ],
    reservas: [
      { id: 20, usuario_id: 2, paquete_id: 2, asientos: '4,5', viaje_id: 7, viaje_fecha: '2026-11-10', viaje_hora: '06:00', placa: 'ABC123' },
      { id: 21, usuario_id: 2, paquete_id: 1, viaje_id: 8, viaje_fecha: '2026-11-11', viaje_hora: '07:30', placa: 'XYZ789',
        pasajero_nombre: 'Pedro Pérez', pasajero_documento: '123456' }
    ]
  };
  return { ui: { ...estadoInicialUi, busqueda, pagina }, tiquetes };
}

describe('store de tiquetes', () => {
  it('un error de acción no borra la lista y deja de guardar', () => {
    const base = { ...estadoInicialTiquetes, pagos: [pago(1, 'pendiente')], guardando: true };
    const e = tiquetesReducer(base, acciones.accionTiqueteError({ mensaje: 'fallo' }));
    expect(e.pagos.length).toBe(1);
    expect(e.guardando).toBe(false);
    expect(e.errorAccion).toBe('fallo');
  });

  it('toma cliente y paquete del pago, y no se rompe si falta la reserva', () => {
    const lista = sel.selectTiquetes(estado());
    expect(lista.find((t) => t.pago.id === 20)?.cliente).toBe('José Ñandú');
    expect(lista.find((t) => t.pago.id === 20)?.paquete).toBe('Cartagena Histórica');
    expect(lista.find((t) => t.pago.id === 20)?.asientos).toBe('4,5');
    expect(lista.find((t) => t.pago.id === 22)?.cliente).toBe('Ana Ruiz');
    expect(lista.find((t) => t.pago.id === 22)?.asientos).toBe('');
  });

  it('trae el pasajero y el viaje de la reserva, sin correr la fecha', () => {
    const t = sel.selectTiquetes(estado()).find((x) => x.pago.id === 21);
    expect(t?.pasajero).toBe('Pedro Pérez');
    expect(t?.pasajeroDocumento).toBe('123456');
    expect(t?.viaje).toBe('11 nov 2026 · 07:30');
    expect(t?.placa).toBe('XYZ789');
    expect(sel.selectTiquetes(estado()).find((x) => x.pago.id === 22)?.viaje).toBe('');
  });

  it('ofrece un viaje por salida, el más reciente primero', () => {
    expect(sel.selectViajesDeTiquetes(estado())).toEqual([
      { id: 8, texto: '11 nov 2026 · 07:30 · Eje Cafetero · XYZ789' },
      { id: 7, texto: '10 nov 2026 · 06:00 · Cartagena Histórica · ABC123' }
    ]);
  });

  it('filtra por viaje y los contadores siguen ese filtro', () => {
    const e = estado('', 'todos', 1, 7);
    expect(sel.selectTiquetesFiltrados(e).map((t) => t.pago.id)).toEqual([20]);
    expect(sel.selectConteoEstados(e)).toEqual({ todos: 1, pendiente: 0, aprobado: 1, rechazado: 0 });
  });

  it('busca por pasajero', () => {
    expect(sel.selectTiquetesFiltrados(estado('pedro perez')).length).toBe(1);
  });

  it('guarda el viaje elegido', () => {
    const e = tiquetesReducer(estadoInicialTiquetes, acciones.filtrarTiquetesPorViaje({ viajeId: 7 }));
    expect(e.filtroViaje).toBe(7);
  });

  it('cuenta por estado', () => {
    expect(sel.selectConteoEstados(estado())).toEqual({ todos: 16, pendiente: 13, aprobado: 2, rechazado: 1 });
  });

  it('filtra por estado y pagina de 12 en 12', () => {
    expect(sel.selectTiquetesFiltrados(estado('', 'aprobado')).length).toBe(2);
    expect(sel.selectTiquetesDePagina(estado('', 'pendiente')).length).toBe(12);
    expect(sel.selectTiquetesDePagina(estado('', 'pendiente', 2)).length).toBe(1);
  });

  it('busca por referencia, cliente, paquete y código sin tildes ni mayúsculas', () => {
    expect(sel.selectTiquetesFiltrados(estado(' ref-20 ')).length).toBe(1);
    expect(sel.selectTiquetesFiltrados(estado('jose nandu')).length).toBe(2);
    expect(sel.selectTiquetesFiltrados(estado('cartagena historica')).length).toBe(1);
    expect(sel.selectTiquetesFiltrados(estado('rt-21')).length).toBe(1);
    expect(sel.selectTiquetesFiltrados(estado('zzz')).length).toBe(0);
  });

  it('combina estado y búsqueda', () => {
    expect(sel.selectTiquetesFiltrados(estado('maria', 'aprobado')).length).toBe(0);
    expect(sel.selectTiquetesFiltrados(estado('jose', 'rechazado')).length).toBe(1);
  });
});
