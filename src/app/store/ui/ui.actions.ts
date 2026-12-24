import { createAction, props } from '@ngrx/store';

/** Se despacha al entrar a un módulo (paquetes, buses, ...). Limpia la búsqueda y la página. */
export const cambiarModulo = createAction('[UI] Cambiar modulo', props<{ modulo: string | null }>());

/** Texto escrito en la barra de búsqueda de arriba. Vuelve a la página 1. */
export const buscar = createAction('[UI] Buscar', props<{ texto: string }>());

/** Página actual del paginador (empieza en 1). */
export const irAPagina = createAction('[UI] Ir a pagina', props<{ pagina: number }>());
