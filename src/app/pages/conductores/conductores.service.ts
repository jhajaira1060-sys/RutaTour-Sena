import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { Asignacion, BusBasico, Conductor, ROL_CONDUCTOR_ID, Viaje, estaSuspendido } from './conductores.modelos';

export interface DatosConductores {
  conductores: Conductor[];
  buses: BusBasico[];
  asignaciones: Asignacion[];
  viajes: Viaje[];
}

@Injectable({ providedIn: 'root' })
export class ConductoresService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private contexto = inject(AgenciaContexto);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: no hay un endpoint solo de conductores; se pide /usuario/ completo y se filtra rol_id 3 en el navegador | endpoint o campo sugerido: /usuario/?rol_id=3 (o /conductor/) con bus asignado y viajes pendientes incluidos | módulo: Conductores
  cargarTodo(): Observable<DatosConductores> {
    const params = this.contexto.params();
    return forkJoin({
      usuarios: this.http.get<Conductor[]>(`${this.api}/usuario/`, { params }),
      buses: this.http.get<BusBasico[]>(`${this.api}/bus/`, { params }).pipe(catchError(() => of([] as BusBasico[]))),
      asignaciones: this.http.get<Asignacion[]>(`${this.api}/bus-conductor/`, { params }).pipe(catchError(() => of([] as Asignacion[]))),
      viajes: this.http.get<Viaje[]>(`${this.api}/viaje/`, { params }).pipe(catchError(() => of([] as Viaje[])))
    }).pipe(
      map((d) => {
        const sesion = this.authService.getSesion();
        let conductores = (d.usuarios || []).filter((u) => u.rol_id === ROL_CONDUCTOR_ID);
        let buses = d.buses || [];
        // El administrador (rol 2) solo ve su agencia; el backend sigue siendo quien valida.
        if (sesion.rolId === 2) {
          conductores = sesion.agenciaId == null ? [] : conductores.filter((u) => Number(u.agencia_id) === sesion.agenciaId);
          buses = sesion.agenciaId == null ? [] : buses.filter((b) => Number(b.agencia_id) === sesion.agenciaId);
        }
        return { conductores, buses, asignaciones: d.asignaciones || [], viajes: d.viajes || [] };
      })
    );
  }

  /** La suspensión se guarda en el backend (usuario.activo): el conductor suspendido no puede iniciar sesión. */
  alternarSuspension(conductor: Conductor): Observable<unknown> {
    return this.http.put(`${this.api}/usuario/${conductor.id}/`, { activo: estaSuspendido(conductor) });
  }

  eliminar(conductorId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/usuario/${conductorId}/`);
  }
}
