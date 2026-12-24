import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { UsuariosService } from '../../pages/usuarios/usuarios.service';
import * as acciones from './usuarios.actions';

@Injectable()
export class UsuariosEffects {
  private actions$ = inject(Actions);
  private servicio = inject(UsuariosService);

  cargar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.cargarUsuarios),
      switchMap(() =>
        this.servicio.cargarTodo().pipe(
          map((datos) => acciones.cargarUsuariosOk({ datos })),
          catchError((err) => {
            console.log(err);
            return of(acciones.cargarUsuariosError({ mensaje: 'No fue posible cargar los usuarios.' }));
          })
        )
      )
    )
  );

  eliminar$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.eliminarUsuario),
      switchMap(({ usuario }) =>
        this.servicio.eliminar(usuario.id).pipe(
          map(() => acciones.cargarUsuarios()),
          catchError((err) => {
            console.log(err);
            return of(acciones.accionUsuarioError({ mensaje: 'No se pudo eliminar el usuario.' }));
          })
        )
      )
    )
  );

  suspension$ = createEffect(() =>
    this.actions$.pipe(
      ofType(acciones.alternarSuspension),
      switchMap(({ usuario }) =>
        // activo === false significa suspendido, así que el nuevo valor es el contrario.
        this.servicio.actualizar(usuario.id, { activo: usuario.activo === false }).pipe(
          map(() => acciones.cargarUsuarios()),
          catchError((err) => {
            console.log(err);
            return of(
              acciones.accionUsuarioError({ mensaje: err?.error?.message || 'No se pudo cambiar la suspensión.' })
            );
          })
        )
      )
    )
  );
}
