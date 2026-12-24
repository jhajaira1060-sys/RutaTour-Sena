import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { DestinoBasico, Hotel } from './hoteles.modelos';

export interface DatosHoteles {
  hoteles: Hotel[];
  /** Destinos que el usuario puede usar: todos, o los de su agencia más los que aún no tienen paquete (rol 2). */
  destinos: DestinoBasico[];
}

interface PaqueteAgencia {
  id: number;
  agencia_id: number;
  destinos?: { id: number }[];
}

interface RelacionPaqueteDestino {
  paquete_id: number;
  destino_id: number;
}

@Injectable({ providedIn: 'root' })
export class HotelesService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private contexto = inject(AgenciaContexto);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: /hospedaje/ no tiene agencia ni imagen; la agencia del hotel se deduce por sus destinos y los paquetes (3 endpoints extra) | endpoint o campo sugerido: "agencia_id" e "imagen" en /hospedaje/ y filtro por agencia en el servidor | módulo: Hoteles
  // BACKEND-PENDIENTE: sin paginación ni búsqueda en servidor (se filtra en el navegador) | endpoint o campo sugerido: /hospedaje/?search=&page= | módulo: Hoteles
  cargarTodo(): Observable<DatosHoteles> {
    return forkJoin({
      hoteles: this.http.get<Hotel[]>(`${this.api}/hospedaje/`, { params: this.contexto.params() }),
      destinos: this.http.get<DestinoBasico[]>(`${this.api}/destino/`).pipe(catchError(() => of([] as DestinoBasico[]))),
      paquetes: this.http.get<PaqueteAgencia[]>(`${this.api}/paquete/`).pipe(catchError(() => of([] as PaqueteAgencia[]))),
      relaciones: this.http.get<RelacionPaqueteDestino[]>(`${this.api}/paquetedestino/`).pipe(catchError(() => of([] as RelacionPaqueteDestino[])))
    }).pipe(
      map((d) => {
        const sesion = this.authService.getSesion();
        const hoteles = d.hoteles || [];
        const destinos = d.destinos || [];
        // El administrador (rol 2) solo ve lo de su agencia; el backend sigue siendo quien valida.
        if (sesion.rolId !== 2) {
          return { hoteles, destinos };
        }
        if (sesion.agenciaId == null) {
          return { hoteles: [], destinos: [] };
        }
        const paquetes = d.paquetes || [];
        const relaciones = d.relaciones || [];
        const deLaAgencia = this.destinosDeAgencia(paquetes, relaciones);
        const enAlgunPaquete = this.destinosEnAlgunPaquete(paquetes, relaciones);
        // Misma regla que Destinos: un destino nuevo todavía no está en un paquete y debe poder recibir hotel.
        const destinosVisibles = !deLaAgencia.size
          ? destinos
          : destinos.filter((dest) => deLaAgencia.has(dest.id) || !enAlgunPaquete.has(dest.id));
        const idsVisibles = new Set(destinosVisibles.map((dest) => dest.id));
        return {
          hoteles: hoteles.filter((hotel) => this.destinosDelHotel(hotel).some((id) => idsVisibles.has(id))),
          destinos: destinosVisibles
        };
      })
    );
  }

  eliminar(hotelId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/hospedaje/${hotelId}/`);
  }

  private destinosDeAgencia(paquetes: PaqueteAgencia[], relaciones: RelacionPaqueteDestino[]): Set<number> {
    const sesion = this.authService.getSesion();
    const delaAgencia = paquetes.filter((p) => Number(p.agencia_id) === sesion.agenciaId);
    const paquetesAgencia = new Set(delaAgencia.map((p) => p.id));
    const ids = new Set(relaciones.filter((r) => paquetesAgencia.has(Number(r.paquete_id))).map((r) => Number(r.destino_id)));
    delaAgencia.forEach((p) => (p.destinos || []).forEach((dest) => dest?.id && ids.add(dest.id)));
    return ids;
  }

  /** Destinos que ya pertenecen a algún paquete, de esta agencia o de otra. */
  private destinosEnAlgunPaquete(paquetes: PaqueteAgencia[], relaciones: RelacionPaqueteDestino[]): Set<number> {
    const ids = new Set(relaciones.map((rel) => Number(rel.destino_id)));
    paquetes.forEach((paquete) => (paquete.destinos || []).forEach((dest) => dest?.id && ids.add(dest.id)));
    return ids;
  }

  /** destino_id y, si el hotel está en varios, destino_ids. */
  private destinosDelHotel(hotel: Hotel): number[] {
    const ids = new Set<number>();
    const principal = Number(hotel.destino_id);
    if (Number.isInteger(principal) && principal > 0) {
      ids.add(principal);
    }
    (hotel.destino_ids || []).forEach((id) => {
      const numero = Number(id);
      if (Number.isInteger(numero) && numero > 0) {
        ids.add(numero);
      }
    });
    return Array.from(ids);
  }
}
