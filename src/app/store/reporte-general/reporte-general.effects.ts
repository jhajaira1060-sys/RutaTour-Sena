import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { ReporteGeneralService } from '../../pages/reporte-general/reporte-general.service';
import { mensajeDeError } from '../../pages/administradores-super/administradores-super.service';
import * as acciones from './reporte-general.actions';

@Injectable()
export class ReporteGeneralEffects {
  private actions$ = inject(Actions);
  private servicio = inject(ReporteGeneralService);

  generar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.generarReporte),
      switchMap(({ desde, hasta }) =>
        this.servicio.cargar(desde, hasta).pipe(
          map((reporte) => acciones.generarReporteOk({ reporte })),
          catchError((err) => of(acciones.generarReporteError({ mensaje: mensajeDeError(err, 'No fue posible generar el reporte.') })))
        )
      )
    )
  );
}
