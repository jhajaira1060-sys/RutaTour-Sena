import { createAction, props } from '@ngrx/store';
import { AgenciaSuper } from '../../pages/agencias-super/agencias-super.service';

export const cargarAgencias = createAction('[Agencias] Cargar');
export const cargarAgenciasOk = createAction('[Agencias] Cargar OK', props<{ agencias: AgenciaSuper[] }>());
export const cargarAgenciasError = createAction('[Agencias] Cargar error', props<{ mensaje: string }>());
export const eliminarAgencia = createAction('[Agencias] Eliminar', props<{ agencia: AgenciaSuper }>());
/** Error de una acción (eliminar). No borra la lista ya cargada. */
export const accionAgenciaError = createAction('[Agencias] Acción con error', props<{ mensaje: string }>());
