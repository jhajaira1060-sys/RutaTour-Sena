import { createFeatureSelector, createSelector } from '@ngrx/store';
import { TiquetesState } from './tiquetes.reducer';
import { coincide, selectBusquedaNormalizada, selectPagina } from '../ui/ui.selectors';
import { paginar } from '../../shared/paginador/paginador';
import { formatearDia, formatearPrecio } from '../../shared/formato';
import { ESTADOS_PAGO, OpcionViaje, Tiquete } from '../../pages/tiquetes/tiquetes.modelos';

export const selectTiquetesState = createFeatureSelector<TiquetesState>('tiquetes');

export const selectPagos = createSelector(selectTiquetesState, (s) => s.pagos);
export const selectFiltroEstado = createSelector(selectTiquetesState, (s) => s.filtroEstado);
export const selectFiltroViaje = createSelector(selectTiquetesState, (s) => s.filtroViaje);
export const selectCargandoTiquetes = createSelector(selectTiquetesState, (s) => s.cargando);
export const selectGuardandoTiquete = createSelector(selectTiquetesState, (s) => s.guardando);
export const selectErrorCargaTiquetes = createSelector(selectTiquetesState, (s) => s.errorCarga);
export const selectErrorAccionTiquetes = createSelector(selectTiquetesState, (s) => s.errorAccion);

/** Cada pago con los datos de su reserva (asientos, pasajero y viaje); cliente, paquete y código ya vienen en /pago/. */
export const selectTiquetes = createSelector(selectTiquetesState, (s): Tiquete[] => {
  const reservas = new Map(s.reservas.map((r) => [r.id, r]));
  return s.pagos
    .map((pago) => {
      const reserva = reservas.get(pago.reserva_id);
      return {
        pago,
        codigo: pago.codigo,
        cliente: pago.cliente,
        correo: pago.correo,
        paquete: pago.paquete,
        asientos: reserva?.asientos || '',
        pasajero: reserva?.pasajero_nombre || '',
        pasajeroDocumento: reserva?.pasajero_documento || '',
        viajeId: reserva?.viaje_id ?? null,
        // La fecha se deja como texto: new Date('2026-11-10') la correría un día en Colombia.
        viaje: reserva?.viaje_fecha ? `${formatearDia(reserva.viaje_fecha)} · ${reserva.viaje_hora}` : '',
        placa: reserva?.placa || ''
      };
    })
    .sort((a, b) => b.pago.id - a.pago.id);
});

/** Viajes que tienen tiquetes, del más reciente al más antiguo (opciones del filtro). */
export const selectViajesDeTiquetes = createSelector(selectTiquetes, (tiquetes): OpcionViaje[] => {
  const viajes = new Map<number, Tiquete>();
  tiquetes.forEach((t) => {
    if (t.viajeId != null) {
      viajes.set(t.viajeId, t);
    }
  });
  return [...viajes.values()]
    .sort((a, b) => b.viaje.localeCompare(a.viaje))
    .map((t) => ({ id: t.viajeId as number, texto: `${t.viaje} · ${t.paquete} · ${t.placa}` }));
});

/** Tiquetes del viaje elegido (todos si no se eligió ninguno). */
export const selectTiquetesDelViaje = createSelector(selectTiquetes, selectFiltroViaje, (tiquetes, viajeId) =>
  viajeId == null ? tiquetes : tiquetes.filter((t) => t.viajeId === viajeId)
);

/** Cuántos tiquetes hay por estado (para los botones de filtro). */
export const selectConteoEstados = createSelector(selectTiquetesDelViaje, (tiquetes) => {
  const conteo: Record<string, number> = { todos: tiquetes.length };
  ESTADOS_PAGO.forEach((e) => (conteo[e] = tiquetes.filter((t) => t.pago.estado === e).length));
  return conteo;
});

/** Tiquetes del estado elegido que coinciden con el buscador. */
export const selectTiquetesFiltrados = createSelector(
  selectTiquetesDelViaje,
  selectFiltroEstado,
  selectBusquedaNormalizada,
  (tiquetes, estado, busqueda): Tiquete[] =>
    tiquetes
      .filter((t) => estado === 'todos' || t.pago.estado === estado)
      .filter((t) =>
        coincide(
          busqueda,
          t.pago.referencia,
          t.codigo,
          t.cliente,
          t.correo,
          t.paquete,
          t.pasajero,
          t.pasajeroDocumento,
          t.viaje,
          t.placa,
          t.pago.estado,
          t.pago.precio,
          formatearPrecio(t.pago.precio)
        )
      )
);

export const selectTiquetesDePagina = createSelector(selectTiquetesFiltrados, selectPagina, (f, pagina) =>
  paginar(f, pagina)
);
