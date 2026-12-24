import { createReducer, on } from '@ngrx/store';
import { Pasajero, Salida } from '../../pages/paquetes/paquetes.modelos';
import * as acciones from './pasajeros.actions';

export interface PasajerosState {
  paqueteId: number | null;
  salidas: Salida[];
  viajeId: number | null;
  pasajeros: Pasajero[];
  cargandoSalidas: boolean;
  cargandoPasajeros: boolean;
  /** Id de la reserva que se está cancelando (para deshabilitar su botón). */
  cancelandoId: number | null;
  error: string;
  aviso: string;
}

export const estadoInicialPasajeros: PasajerosState = {
  paqueteId: null,
  salidas: [],
  viajeId: null,
  pasajeros: [],
  cargandoSalidas: false,
  cargandoPasajeros: false,
  cancelandoId: null,
  error: '',
  aviso: ''
};

export const pasajerosReducer = createReducer(
  estadoInicialPasajeros,
  // Otro paquete: se empieza de cero para no mostrar pasajeros del anterior.
  on(acciones.cargarSalidas, (_estado, { paqueteId }) => ({ ...estadoInicialPasajeros, paqueteId, cargandoSalidas: true })),
  on(acciones.cargarSalidasOk, (estado, { paqueteId, salidas }) =>
    paqueteId === estado.paqueteId ? { ...estado, salidas, cargandoSalidas: false } : estado
  ),
  on(acciones.cargarSalidasError, (estado, { mensaje }) => ({ ...estado, cargandoSalidas: false, error: mensaje })),
  on(acciones.elegirSalida, (estado, { viajeId }) => ({
    ...estado,
    viajeId,
    // Si es otra salida, se vacía la lista; si es la misma (recarga), se conserva mientras llega la nueva.
    pasajeros: viajeId === estado.viajeId ? estado.pasajeros : [],
    cargandoPasajeros: true,
    error: ''
  })),
  on(acciones.cargarPasajerosOk, (estado, { pasajeros }) => ({ ...estado, pasajeros, cargandoPasajeros: false })),
  on(acciones.cargarPasajerosError, (estado, { mensaje }) => ({
    ...estado,
    pasajeros: [],
    cargandoPasajeros: false,
    error: mensaje
  })),
  on(acciones.cancelarReserva, (estado, { reservaId }) => ({ ...estado, cancelandoId: reservaId, error: '', aviso: '' })),
  on(acciones.cancelarReservaOk, (estado) => ({ ...estado, cancelandoId: null, aviso: 'Reserva cancelada. Sus sillas quedaron libres.' })),
  on(acciones.cancelarReservaError, (estado, { mensaje }) => ({ ...estado, cancelandoId: null, error: mensaje }))
);
