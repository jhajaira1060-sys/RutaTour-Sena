import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, mergeMap, switchMap } from 'rxjs/operators';
import { ReportesService } from '../../pages/reportes/reportes.service';
import { mensajeDeError } from '../../pages/administradores-super/administradores-super.service';
import * as acciones from './reportes.actions';

@Injectable()
export class ReportesEffects {
  private actions$ = inject(Actions);
  private servicio = inject(ReportesService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarReportes),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((novedades) => acciones.cargarReportesOk({ novedades: Array.isArray(novedades) ? novedades : [] })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarReportesError({ mensaje: 'No fue posible cargar los reportes.' }));
          })
        )
      )
    )
  );

  marcar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.marcarNovedad),
      mergeMap(({ id, resuelta }) =>
        this.servicio.marcarResuelta(id, resuelta).pipe(
          map((novedad) => acciones.marcarNovedadOk({ novedad })),
          catchError((err) => of(acciones.marcarNovedadError({ mensaje: mensajeDeError(err, 'No fue posible cambiar el estado.') })))
        )
      )
    )
  );
}
