import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { DestinosService } from '../../pages/destinos/destinos.service';
import * as acciones from './destinos.actions';

@Injectable()
export class DestinosEffects {
  private actions$ = inject(Actions);
  private servicio = inject(DestinosService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarDestinos),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarDestinosOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarDestinosError({ mensaje: 'No fue posible cargar los destinos.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarDestino),
      switchMap(({ destino }) =>
        this.servicio.eliminar(destino.id).pipe(
          map(() => acciones.cargarDestinos()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionDestinoError({ mensaje: err?.error?.message || 'No se pudo eliminar el destino.' }));
          })
        )
      )
    )
  );
}
