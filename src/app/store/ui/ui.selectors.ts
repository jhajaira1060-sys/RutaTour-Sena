import { createFeatureSelector, createSelector } from '@ngrx/store';
import { UiState } from './ui.reducer';

/** Quita espacios sobrantes, mayúsculas y tildes para comparar textos ("Bogotá " == "bogota"). */
export function normalizarTexto(texto: string | null | undefined): string {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
}

/** Indica si algún campo contiene el texto buscado. Una búsqueda vacía coincide con todo. */
export function coincide(busquedaNormalizada: string, ...campos: Array<string | number | null | undefined>): boolean {
  if (!busquedaNormalizada) {
    return true;
  }
  return campos.some((campo) => normalizarTexto(String(campo ?? '')).includes(busquedaNormalizada));
}

export const selectUi = createFeatureSelector<UiState>('ui');

export const selectModulo = createSelector(selectUi, (ui) => ui.modulo);
export const selectBusqueda = createSelector(selectUi, (ui) => ui.busqueda);
export const selectBusquedaNormalizada = createSelector(selectBusqueda, (texto) => normalizarTexto(texto));
export const selectPagina = createSelector(selectUi, (ui) => ui.pagina);
