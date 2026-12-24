import { createAction, props } from '@ngrx/store';
import { AdministradorSuper, DatosAdministradores } from '../../pages/administradores-super/administradores-super.service';

export const cargarAdministradores = createAction('[Administradores] Cargar');
export const cargarAdministradoresOk = createAction('[Administradores] Cargar OK', props<{ datos: DatosAdministradores }>());
export const cargarAdministradoresError = createAction('[Administradores] Cargar error', props<{ mensaje: string }>());
/** Muestra solo los administradores de una agencia (null = todas). Viene del enlace ?agencia=ID. */
export const filtrarPorAgencia = createAction('[Administradores] Filtrar por agencia', props<{ agenciaId: number | null }>());
/** Suspende (activo=false) o reactiva (activo=true) al administrador; se guarda en el backend. */
export const alternarSuspensionAdministrador = createAction(
  '[Administradores] Alternar suspensión',
  props<{ admin: AdministradorSuper }>()
);
export const eliminarAdministrador = createAction('[Administradores] Eliminar', props<{ admin: AdministradorSuper }>());
/** Error de una acción (eliminar, suspender). No borra la lista ya cargada. */
export const accionAdministradorError = createAction('[Administradores] Acción con error', props<{ mensaje: string }>());
