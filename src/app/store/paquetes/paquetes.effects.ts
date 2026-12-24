import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { PaquetesService } from '../../pages/paquetes/paquetes.service';
import { estaSuspendido } from '../../pages/paquetes/paquetes.modelos';
import * as acciones from './paquetes.actions';

@Injectable()
export class PaquetesEffects {
  private actions$ = inject(Actions);
  private servicio = inject(PaquetesService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarPaquetes),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarPaquetesOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarPaquetesError({ mensaje: 'No fue posible cargar los paquetes.' }));
          })
        )
      )
    )
  );

  alternarSuspension$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.alternarSuspension),
      switchMap(({ paquete }) =>
        this.servicio.cambiarEstado(paquete, estaSuspendido(paquete) ? 'activo' : 'suspendido').pipe(
          map(() => acciones.cargarPaquetes()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionPaqueteError({ mensaje: 'No se pudo cambiar el estado del paquete.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarPaquete),
      switchMap(({ paquete }) =>
        this.servicio.eliminar(paquete.id).pipe(
          map(() => acciones.cargarPaquetes()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionPaqueteError({ mensaje: err?.error?.mensaje || err?.error?.message || 'No se pudo eliminar el paquete.' }));
          })
        )
      )
    )
  );
}
