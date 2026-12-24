import { createAction, props } from '@ngrx/store';
import { DatosConductores } from '../../pages/conductores/conductores.service';
import { Conductor } from '../../pages/conductores/conductores.modelos';

export const cargarConductores = createAction('[Conductores] Cargar');
export const cargarConductoresOk = createAction('[Conductores] Cargar OK', props<{ datos: DatosConductores }>());
export const cargarConductoresError = createAction('[Conductores] Cargar error', props<{ mensaje: string }>());
export const alternarSuspensionConductor = createAction('[Conductores] Suspender o reactivar', props<{ conductor: Conductor }>());
export const eliminarConductor = createAction('[Conductores] Eliminar', props<{ conductor: Conductor }>());
/** Error de una acción (suspender, eliminar). No borra la lista ya cargada. */
export const accionConductorError = createAction('[Conductores] Acción con error', props<{ mensaje: string }>());
