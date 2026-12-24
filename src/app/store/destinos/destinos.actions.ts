import { createAction, props } from '@ngrx/store';
import { DatosDestinos } from '../../pages/destinos/destinos.service';
import { Destino } from '../../pages/destinos/destinos.modelos';

export const cargarDestinos = createAction('[Destinos] Cargar');
export const cargarDestinosOk = createAction('[Destinos] Cargar OK', props<{ datos: DatosDestinos }>());
export const cargarDestinosError = createAction('[Destinos] Cargar error', props<{ mensaje: string }>());
export const eliminarDestino = createAction('[Destinos] Eliminar', props<{ destino: Destino }>());
/** Error de una acción (eliminar). No borra la lista ya cargada. */
export const accionDestinoError = createAction('[Destinos] Acción con error', props<{ mensaje: string }>());
