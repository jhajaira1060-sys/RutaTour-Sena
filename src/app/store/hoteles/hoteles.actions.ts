import { createAction, props } from '@ngrx/store';
import { DatosHoteles } from '../../pages/hoteles/hoteles.service';
import { Hotel } from '../../pages/hoteles/hoteles.modelos';

export const cargarHoteles = createAction('[Hoteles] Cargar');
export const cargarHotelesOk = createAction('[Hoteles] Cargar OK', props<{ datos: DatosHoteles }>());
export const cargarHotelesError = createAction('[Hoteles] Cargar error', props<{ mensaje: string }>());
export const eliminarHotel = createAction('[Hoteles] Eliminar', props<{ hotel: Hotel }>());
/** Error de una acción (eliminar). No borra la lista ya cargada. */
export const accionHotelError = createAction('[Hoteles] Acción con error', props<{ mensaje: string }>());
