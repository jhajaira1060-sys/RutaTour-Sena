import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { AgenciasSuperService } from '../../pages/agencias-super/agencias-super.service';
import * as acciones from './agencias-super.actions';

@Injectable()
export class AgenciasSuperEffects {
  private actions$ = inject(Actions);
  private servicio = inject(AgenciasSuperService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarAgencias),
      switchMap(() =>
        this.servicio.listar().pipe(
          map((respuesta) => acciones.cargarAgenciasOk({ agencias: Array.isArray(respuesta) ? respuesta : [] })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarAgenciasError({ mensaje: 'No fue posible cargar las agencias.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarAgencia),
      switchMap(({ agencia }) =>
        this.servicio.eliminar(agencia.id).pipe(
          map(() => acciones.cargarAgencias()),
          catchError((err) => {
            console.log(err);
            const detalle = err?.error?.detail || err?.error?.message;
            return of(
              acciones.accionAgenciaError({
                mensaje: detalle
                  ? String(detalle)
                  : 'No se pudo eliminar la agencia. Puede tener usuarios o paquetes asociados.'
              })
            );
          })
        )
      )
    )
  );
}
