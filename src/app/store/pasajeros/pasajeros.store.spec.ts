import { pasajerosReducer, estadoInicialPasajeros, PasajerosState } from './pasajeros.reducer';
import * as acciones from './pasajeros.actions';
import * as sel from './pasajeros.selectors';
import { Pasajero, Salida } from '../../pages/paquetes/paquetes.modelos';

const salida = (id: number, estado: string): Salida => ({ id, paquete_id: 1, placa: 'ABC123', fecha: '2026-11-10', hora: '06:30', estado });
const pasajero = (id: number): Pasajero => ({
  id, nombre: `P${id}`, documento: '123', codigo: `RT-${id}-AAAA0000`, asiento: '1', estado: 'PENDIENTE',
  pago_estado: 'aprobado', viaje_id: 7, viaje_fecha: '2026-11-10', viaje_hora: '06:30'
});

describe('store de pasajeros (RUT-52)', () => {
  it('abre primero la salida en curso, luego la programada, luego la última', () => {
    expect(sel.salidaInicial([salida(1, 'COMPLETADO'), salida(2, 'PROGRAMADO'), salida(3, 'EN_CURSO')])?.id).toBe(3);
    expect(sel.salidaInicial([salida(1, 'COMPLETADO'), salida(2, 'PROGRAMADO')])?.id).toBe(2);
    expect(sel.salidaInicial([salida(1, 'COMPLETADO'), salida(4, 'COMPLETADO')])?.id).toBe(4);
    expect(sel.salidaInicial([])).toBeNull();
  });

  it('al cambiar de paquete limpia los pasajeros del anterior', () => {
    const conDatos: PasajerosState = { ...estadoInicialPasajeros, paqueteId: 1, viajeId: 7, pasajeros: [pasajero(1)] };
    const s = pasajerosReducer(conDatos, acciones.cargarSalidas({ paqueteId: 2 }));
    expect(s.paqueteId).toBe(2);
    expect(s.pasajeros).toEqual([]);
    expect(s.viajeId).toBeNull();
  });

  it('ignora salidas que llegan tarde de otro paquete', () => {
    const s = pasajerosReducer({ ...estadoInicialPasajeros, paqueteId: 2 }, acciones.cargarSalidasOk({ paqueteId: 1, salidas: [salida(1, 'PROGRAMADO')] }));
    expect(s.salidas).toEqual([]);
  });

  it('elegir otra salida vacía la lista; recargar la misma la conserva mientras llega', () => {
    const base: PasajerosState = { ...estadoInicialPasajeros, paqueteId: 1, viajeId: 7, pasajeros: [pasajero(1)] };
    expect(pasajerosReducer(base, acciones.elegirSalida({ paqueteId: 1, viajeId: 8 })).pasajeros).toEqual([]);
    expect(pasajerosReducer(base, acciones.elegirSalida({ paqueteId: 1, viajeId: 7 })).pasajeros.length).toBe(1);
  });

  it('cancelar marca la reserva en curso y luego avisa; el error del backend (403) se muestra', () => {
    const base: PasajerosState = { ...estadoInicialPasajeros, paqueteId: 1, viajeId: 7, pasajeros: [pasajero(1)] };
    const cancelando = pasajerosReducer(base, acciones.cancelarReserva({ paqueteId: 1, viajeId: 7, reservaId: 1 }));
    expect(cancelando.cancelandoId).toBe(1);
    expect(pasajerosReducer(cancelando, acciones.cancelarReservaOk({ paqueteId: 1, viajeId: 7, reservaId: 1 })).aviso).toContain('cancelada');
    const error = pasajerosReducer(cancelando, acciones.cancelarReservaError({ mensaje: 'Solo la agencia puede cancelar la reserva' }));
    expect(error.cancelandoId).toBeNull();
    expect(error.error).toBe('Solo la agencia puede cancelar la reserva');
  });

  it('un 403 al cargar no deja pasajeros visibles', () => {
    const base: PasajerosState = { ...estadoInicialPasajeros, paqueteId: 1, viajeId: 7, pasajeros: [pasajero(1)] };
    const s = pasajerosReducer(base, acciones.cargarPasajerosError({ mensaje: 'El conductor consulta los pasajeros desde su viaje' }));
    expect(s.pasajeros).toEqual([]);
  });
});
