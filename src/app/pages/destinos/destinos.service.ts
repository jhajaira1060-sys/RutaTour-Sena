import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { Destino, Hospedaje, ImagenDestino } from './destinos.modelos';

export interface DatosDestinos {
  /** Destinos que el usuario puede ver: todos, o los de su agencia más los que aún no tienen paquete (rol 2). */
  destinos: Destino[];
  hoteles: Hospedaje[];
  imagenes: ImagenDestino[];
}

interface PaqueteAgencia {
  id: number;
  agencia_id: number;
  destinos?: Destino[];
}

interface Relacion {
  paquete_id: number;
  destino_id: number;
}

@Injectable({ providedIn: 'root' })
export class DestinosService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private contexto = inject(AgenciaContexto);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: /destino/ no trae su imagen ni sus hoteles; hoy se cruza /imagen/ y /hospedaje/ por destino_id en el navegador | endpoint o campo sugerido: "imagen" y "hoteles" dentro de /destino/ | módulo: Destinos
  // BACKEND-PENDIENTE: /destino/ no indica la agencia; la visibilidad del admin se deduce por paquetes y /paquetedestino/ | endpoint o campo sugerido: filtro por agencia en el servidor (/destino/?agencia_id=) | módulo: Destinos
  cargarTodo(): Observable<DatosDestinos> {
    return forkJoin({
      destinos: this.http.get<Destino[]>(`${this.api}/destino/`, { params: this.contexto.params() }),
      hoteles: this.http.get<Hospedaje[]>(`${this.api}/hospedaje/`).pipe(catchError(() => of([] as Hospedaje[]))),
      paquetes: this.http.get<PaqueteAgencia[]>(`${this.api}/paquete/`).pipe(catchError(() => of([] as PaqueteAgencia[]))),
      relaciones: this.http.get<Relacion[]>(`${this.api}/paquetedestino/`).pipe(catchError(() => of([] as Relacion[]))),
      imagenes: this.http.get<ImagenDestino[]>(`${this.api}/imagen/`).pipe(catchError(() => of([] as ImagenDestino[])))
    }).pipe(
      map((d) => {
        const destinos = d.destinos || [];
        const paquetes = d.paquetes || [];
        const relaciones = d.relaciones || [];
        const deLaAgencia = this.destinosDeAgencia(paquetes, relaciones);
        const enAlgunPaquete = this.destinosEnAlgunPaquete(paquetes, relaciones);
        const sesion = this.authService.getSesion();
        // El destino nuevo no tiene fila en /paquetedestino/ hasta que se elige en un paquete.
        // Si el admin ya tiene otros destinos ligados, ese filtro lo ocultaba en esta pantalla.
        const visibles = sesion.rolId !== 2 || !deLaAgencia.size
          ? destinos
          : destinos.filter((dest) => deLaAgencia.has(dest.id) || !enAlgunPaquete.has(dest.id));
        return { destinos: visibles, hoteles: d.hoteles || [], imagenes: d.imagenes || [] };
      })
    );
  }

  eliminar(destinoId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/destino/${destinoId}/`);
  }

  private destinosDeAgencia(paquetes: PaqueteAgencia[], relaciones: Relacion[]): Set<number> {
    const sesion = this.authService.getSesion();
    if (sesion.rolId !== 2 || sesion.agenciaId == null) {
      return new Set();
    }
    const delaAgencia = paquetes.filter((p) => Number(p.agencia_id) === sesion.agenciaId);
    const paquetesAgencia = new Set(delaAgencia.map((p) => p.id));
    const ids = new Set(relaciones.filter((r) => paquetesAgencia.has(Number(r.paquete_id))).map((r) => Number(r.destino_id)));
    delaAgencia.forEach((p) => (p.destinos || []).forEach((dest) => dest?.id && ids.add(dest.id)));
    return ids;
  }

  /** Destinos que ya pertenecen a algún paquete, de esta agencia o de otra. */
  private destinosEnAlgunPaquete(paquetes: PaqueteAgencia[], relaciones: Relacion[]): Set<number> {
    const ids = new Set(relaciones.map((rel) => Number(rel.destino_id)));
    paquetes.forEach((paquete) => (paquete.destinos || []).forEach((dest) => dest?.id && ids.add(dest.id)));
    return ids;
  }
}
