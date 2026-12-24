import { createAction, props } from '@ngrx/store';
import { DatosBuses } from '../../pages/buses/buses.service';
import { Bus } from '../../pages/buses/buses.modelos';

export const cargarBuses = createAction('[Buses] Cargar');
export const cargarBusesOk = createAction('[Buses] Cargar OK', props<{ datos: DatosBuses }>());
export const cargarBusesError = createAction('[Buses] Cargar error', props<{ mensaje: string }>());
export const eliminarBus = createAction('[Buses] Eliminar', props<{ bus: Bus }>());
/** Error de una acción (eliminar). No borra la lista ya cargada. */
export const accionBusError = createAction('[Buses] Acción con error', props<{ mensaje: string }>());
