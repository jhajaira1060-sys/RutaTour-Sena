import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ConductoresService } from '../../pages/conductores/conductores.service';
import * as acciones from './conductores.actions';

@Injectable()
export class ConductoresEffects {
  private actions$ = inject(Actions);
  private servicio = inject(ConductoresService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarConductores),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarConductoresOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarConductoresError({ mensaje: 'No fue posible cargar los conductores.' }));
          })
        )
      )
    )
  );

  alternarSuspension$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.alternarSuspensionConductor),
      switchMap(({ conductor }) =>
        this.servicio.alternarSuspension(conductor).pipe(
          map(() => acciones.cargarConductores()),
          catchError((err) =>
            of(acciones.accionConductorError({ mensaje: err?.error?.message || 'No se pudo cambiar la suspensión.' }))
          )
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarConductor),
      switchMap(({ conductor }) =>
        this.servicio.eliminar(conductor.id).pipe(
          map(() => acciones.cargarConductores()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionConductorError({ mensaje: err?.error?.message || 'No se pudo eliminar el conductor.' }));
          })
        )
      )
    )
  );
}
