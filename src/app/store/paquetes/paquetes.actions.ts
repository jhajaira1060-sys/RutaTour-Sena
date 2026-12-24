import { createAction, props } from '@ngrx/store';
import { DatosPaquetes } from '../../pages/paquetes/paquetes.service';
import { Paquete } from '../../pages/paquetes/paquetes.modelos';

export const cargarPaquetes = createAction('[Paquetes] Cargar');
export const cargarPaquetesOk = createAction('[Paquetes] Cargar OK', props<{ datos: DatosPaquetes }>());
export const cargarPaquetesError = createAction('[Paquetes] Cargar error', props<{ mensaje: string }>());

export const alternarSuspension = createAction('[Paquetes] Suspender o reactivar', props<{ paquete: Paquete }>());
export const eliminarPaquete = createAction('[Paquetes] Eliminar', props<{ paquete: Paquete }>());
/** Error de una acción (suspender, eliminar). No borra la lista ya cargada. */
export const accionPaqueteError = createAction('[Paquetes] Acción con error', props<{ mensaje: string }>());
export const limpiarErrorPaquetes = createAction('[Paquetes] Limpiar error');
