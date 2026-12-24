import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { EMPTY, of } from 'rxjs';
import { catchError, exhaustMap, map, mergeMap, switchMap } from 'rxjs/operators';
import { PaquetesService } from '../../pages/paquetes/paquetes.service';
import { mensajeDeError } from '../../pages/administradores-super/administradores-super.service';
import * as acciones from './pasajeros.actions';
import { salidaInicial } from './pasajeros.selectors';

@Injectable()
export class PasajerosEffects {
  private actions$ = inject(Actions);
  private servicio = inject(PaquetesService);

  cargarSalidas$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarSalidas),
      switchMap(({ paqueteId }) =>
        this.servicio.salidas(paqueteId).pipe(
          map((salidas) => acciones.cargarSalidasOk({ paqueteId, salidas })),
          catchError((err) => of(acciones.cargarSalidasError({ mensaje: mensajeDeError(err, 'No fue posible cargar las salidas.') })))
        )
      )
    )
  );

  /** Al llegar las salidas se abre una automáticamente (ver salidaInicial). */
  abrirPrimera$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarSalidasOk),
      mergeMap(({ paqueteId, salidas }) => {
        const salida = salidaInicial(salidas);
        return salida ? of(acciones.elegirSalida({ paqueteId, viajeId: salida.id })) : EMPTY;
      })
    )
  );

  cargarPasajeros$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.elegirSalida),
      switchMap(({ paqueteId, viajeId }) =>
        this.servicio.pasajeros(paqueteId, viajeId).pipe(
          map((pasajeros) => acciones.cargarPasajerosOk({ pasajeros })),
          catchError((err) => of(acciones.cargarPasajerosError({ mensaje: mensajeDeError(err, 'No fue posible cargar los pasajeros.') })))
        )
      )
    )
  );

  cancelar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cancelarReserva),
      exhaustMap(({ paqueteId, viajeId, reservaId }) =>
        this.servicio.cancelarReserva(reservaId).pipe(
          map(() => acciones.cancelarReservaOk({ paqueteId, viajeId, reservaId })),
          catchError((err) => of(acciones.cancelarReservaError({ mensaje: mensajeDeError(err, 'No fue posible cancelar la reserva.') })))
        )
      )
    )
  );

  /** Después de cancelar, la lista se vuelve a pedir al servidor (no se borra solo en el navegador). */
  recargarTrasCancelar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cancelarReservaOk),
      map(({ paqueteId, viajeId }) => acciones.elegirSalida({ paqueteId, viajeId }))
    )
  );
}
