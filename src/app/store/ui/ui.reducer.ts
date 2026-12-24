import { createReducer, on } from '@ngrx/store';
import { buscar, cambiarModulo, irAPagina } from './ui.actions';

export interface UiState {
  modulo: string | null;
  busqueda: string;
  pagina: number;
}

export const estadoInicialUi: UiState = {
  modulo: null,
  busqueda: '',
  pagina: 1
};

export const uiReducer = createReducer(
  estadoInicialUi,
  // Si se navega dentro del mismo módulo (lista -> detalle -> lista) se conserva la búsqueda.
  on(cambiarModulo, (estado, { modulo }) =>
    estado.modulo === modulo ? estado : { modulo, busqueda: '', pagina: 1 }
  ),
  // El texto se guarda tal cual lo escribe la persona; se normaliza al leerlo (ver selectores).
  on(buscar, (estado, { texto }) => ({ ...estado, busqueda: texto, pagina: 1 })),
  on(irAPagina, (estado, { pagina }) => ({ ...estado, pagina: Math.max(1, Math.floor(pagina) || 1) }))
);
