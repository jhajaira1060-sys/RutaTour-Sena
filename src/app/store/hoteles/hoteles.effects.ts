import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { HotelesService } from '../../pages/hoteles/hoteles.service';
import * as acciones from './hoteles.actions';

@Injectable()
export class HotelesEffects {
  private actions$ = inject(Actions);
  private servicio = inject(HotelesService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarHoteles),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarHotelesOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarHotelesError({ mensaje: 'No fue posible cargar los hoteles.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarHotel),
      switchMap(({ hotel }) =>
        this.servicio.eliminar(hotel.id).pipe(
          map(() => acciones.cargarHoteles()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionHotelError({ mensaje: err?.error?.message || 'No se pudo eliminar el hotel.' }));
          })
        )
      )
    )
  );
}
