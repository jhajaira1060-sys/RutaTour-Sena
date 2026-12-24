import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, concatMap, mergeMap, map, switchMap } from 'rxjs/operators';
import { TiquetesService } from '../../pages/tiquetes/tiquetes.service';
import * as acciones from './tiquetes.actions';

@Injectable()
export class TiquetesEffects {
  private actions$ = inject(Actions);
  private servicio = inject(TiquetesService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarTiquetes),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarTiquetesOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarTiquetesError({ mensaje: 'No fue posible cargar los tiquetes.' }));
          })
        )
      )
    )
  );

  cambiarEstado$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cambiarEstadoPago),
      // concatMap: si llegan dos clics, se atienden en orden y ninguna respuesta se descarta.
      concatMap(({ id, estado, motivo }) =>
        this.servicio.cambiarEstado(id, estado, motivo).pipe(
          // Se confirma y se vuelve a cargar la lista para ver el estado real guardado en el backend.
          mergeMap(() => [acciones.cambiarEstadoPagoOk(), acciones.cargarTiquetes()]),
          catchError((err) => {
            console.log(err);
            return of(
              acciones.accionTiqueteError({
                mensaje: err?.error?.message || 'No se pudo cambiar el estado del pago.'
              })
            );
          })
        )
      )
    )
  );
}
