import { createAction, props } from '@ngrx/store';
import { DatosTiquetes } from '../../pages/tiquetes/tiquetes.service';

export const cargarTiquetes = createAction('[Tiquetes] Cargar');
export const cargarTiquetesOk = createAction('[Tiquetes] Cargar OK', props<{ datos: DatosTiquetes }>());
export const cargarTiquetesError = createAction('[Tiquetes] Cargar error', props<{ mensaje: string }>());
/** Filtro de la lista: 'todos', 'pendiente', 'aprobado' o 'rechazado'. */
export const filtrarTiquetes = createAction('[Tiquetes] Filtrar por estado', props<{ estado: string }>());
/** Filtro por viaje: null = todos los viajes. */
export const filtrarTiquetesPorViaje = createAction('[Tiquetes] Filtrar por viaje', props<{ viajeId: number | null }>());
/** Aprobar o rechazar un pago (al rechazar se envía el motivo). */
export const cambiarEstadoPago = createAction(
  '[Tiquetes] Cambiar estado del pago',
  props<{ id: number; estado: string; motivo: string }>()
);
export const cambiarEstadoPagoOk = createAction('[Tiquetes] Cambiar estado OK');
/** Error de una acción (aprobar/rechazar). No borra la lista ya cargada. */
export const accionTiqueteError = createAction('[Tiquetes] Acción con error', props<{ mensaje: string }>());
