import { createAction, props } from '@ngrx/store';
import { DatosUsuarios, Usuario } from '../../pages/usuarios/usuarios.service';

export const cargarUsuarios = createAction('[Usuarios] Cargar');
export const cargarUsuariosOk = createAction('[Usuarios] Cargar OK', props<{ datos: DatosUsuarios }>());
export const cargarUsuariosError = createAction('[Usuarios] Cargar error', props<{ mensaje: string }>());
export const eliminarUsuario = createAction('[Usuarios] Eliminar', props<{ usuario: Usuario }>());
/** Suspende (activo=false) o reactiva (activo=true) la cuenta; se guarda en el backend. */
export const alternarSuspension = createAction('[Usuarios] Alternar suspensión', props<{ usuario: Usuario }>());
/** Error de una acción (eliminar, suspender). No borra la lista ya cargada. */
export const accionUsuarioError = createAction('[Usuarios] Acción con error', props<{ mensaje: string }>());
