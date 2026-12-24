import { createFeatureSelector, createSelector } from '@ngrx/store';
import { Salida } from '../../pages/paquetes/paquetes.modelos';
import { PasajerosState } from './pasajeros.reducer';

export const selectPasajerosState = createFeatureSelector<PasajerosState>('pasajeros');

export const selectSalidas = createSelector(selectPasajerosState, (s) => s.salidas);
export const selectViajeId = createSelector(selectPasajerosState, (s) => s.viajeId);
export const selectPasajeros = createSelector(selectPasajerosState, (s) => s.pasajeros);
export const selectCargandoSalidas = createSelector(selectPasajerosState, (s) => s.cargandoSalidas);
export const selectCargandoPasajeros = createSelector(selectPasajerosState, (s) => s.cargandoPasajeros);
export const selectCancelandoId = createSelector(selectPasajerosState, (s) => s.cancelandoId);
export const selectErrorPasajeros = createSelector(selectPasajerosState, (s) => s.error);
export const selectAvisoPasajeros = createSelector(selectPasajerosState, (s) => s.aviso);

export const selectSalidaElegida = createSelector(
  selectSalidas,
  selectViajeId,
  (salidas, viajeId): Salida | null => salidas.find((s) => s.id === viajeId) ?? null
);

/** Salida que se abre primero: la que está en curso, si no la próxima programada, si no la más reciente. */
export function salidaInicial(salidas: Salida[]): Salida | null {
  return (
    salidas.find((s) => s.estado === 'EN_CURSO') ??
    salidas.find((s) => s.estado === 'PROGRAMADO') ??
    salidas[salidas.length - 1] ??
    null
  );
}
