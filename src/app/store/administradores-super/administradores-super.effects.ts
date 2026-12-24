import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { AdministradoresSuperService, mensajeDeError } from '../../pages/administradores-super/administradores-super.service';
import * as acciones from './administradores-super.actions';

@Injectable()
export class AdministradoresSuperEffects {
  private actions$ = inject(Actions);
  private servicio = inject(AdministradoresSuperService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarAdministradores),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarAdministradoresOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(
              acciones.cargarAdministradoresError({ mensaje: mensajeDeError(err, 'No fue posible cargar los administradores.') })
            );
          })
        )
      )
    )
  );

  suspension$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.alternarSuspensionAdministrador),
      switchMap(({ admin }) =>
        // activo === false significa suspendido, así que el nuevo valor es el contrario.
        this.servicio.cambiarActivo(admin.id, admin.activo === false).pipe(
          map(() => acciones.cargarAdministradores()),
          catchError((err) =>
            of(acciones.accionAdministradorError({ mensaje: mensajeDeError(err, 'No se pudo cambiar la suspensión.') }))
          )
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarAdministrador),
      switchMap(({ admin }) =>
        this.servicio.eliminar(admin.id).pipe(
          map(() => acciones.cargarAdministradores()),
          catchError((err) => {
            console.log(err);
            return of(
              acciones.accionAdministradorError({ mensaje: mensajeDeError(err, 'No se pudo eliminar el administrador.') })
            );
          })
        )
      )
    )
  );
}
