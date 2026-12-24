import { createAction, props } from '@ngrx/store';
import { Pasajero, Salida } from '../../pages/paquetes/paquetes.modelos';

// Lista de pasajeros de una salida del paquete (RUT-52, HU-W-29).

export const cargarSalidas = createAction('[Pasajeros] Cargar salidas', props<{ paqueteId: number }>());
export const cargarSalidasOk = createAction(
  '[Pasajeros] Cargar salidas OK',
  props<{ paqueteId: number; salidas: Salida[] }>()
);
export const cargarSalidasError = createAction('[Pasajeros] Cargar salidas error', props<{ mensaje: string }>());

/** Elegir una salida también recarga sus pasajeros desde el servidor. */
export const elegirSalida = createAction('[Pasajeros] Elegir salida', props<{ paqueteId: number; viajeId: number }>());
export const cargarPasajerosOk = createAction('[Pasajeros] Cargar pasajeros OK', props<{ pasajeros: Pasajero[] }>());
export const cargarPasajerosError = createAction('[Pasajeros] Cargar pasajeros error', props<{ mensaje: string }>());

export const cancelarReserva = createAction(
  '[Pasajeros] Cancelar reserva',
  props<{ paqueteId: number; viajeId: number; reservaId: number }>()
);
export const cancelarReservaOk = createAction(
  '[Pasajeros] Cancelar reserva OK',
  props<{ paqueteId: number; viajeId: number; reservaId: number }>()
);
export const cancelarReservaError = createAction('[Pasajeros] Cancelar reserva error', props<{ mensaje: string }>());
