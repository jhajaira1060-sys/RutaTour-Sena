import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { BusesService } from '../../pages/buses/buses.service';
import * as acciones from './buses.actions';

@Injectable()
export class BusesEffects {
  private actions$ = inject(Actions);
  private servicio = inject(BusesService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarBuses),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarBusesOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarBusesError({ mensaje: 'No fue posible cargar los buses.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarBus),
      switchMap(({ bus }) =>
        this.servicio.eliminar(bus.id).pipe(
          map(() => acciones.cargarBuses()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionBusError({ mensaje: err?.error?.message || 'No se pudo eliminar el bus.' }));
          })
        )
      )
    )
  );
}
