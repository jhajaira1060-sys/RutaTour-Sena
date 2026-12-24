import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { API_URL } from '../../api';
import { AuthService } from '../../layout/admin-layout/auth.service';
import { AgenciaContexto } from '../agencias-super/agencia-contexto.service';
import { Agencia, AsientosBus, Bus, Marca, PaqueteBasico, TipoBus, TipoBusNuevo } from './buses.modelos';

export interface DatosBuses {
  buses: Bus[];
  agencias: Agencia[];
  tiposBus: TipoBus[];
  paquetes: PaqueteBasico[];
}

@Injectable({ providedIn: 'root' })
export class BusesService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private contexto = inject(AgenciaContexto);
  private readonly api = API_URL;

  // BACKEND-PENDIENTE: el listado de buses no trae el nombre del tipo ni la capacidad; se cruza /tipobus/ en el navegador | endpoint o campo sugerido: "tipo_bus_nombre" y "capacidad" dentro de /bus/ | módulo: Buses
  // BACKEND-PENDIENTE: sin paginación ni búsqueda en servidor (se filtra en el navegador) | endpoint o campo sugerido: /bus/?search=&page= | módulo: Buses
  cargarTodo(): Observable<DatosBuses> {
    return forkJoin({
      buses: this.http.get<Bus[]>(`${this.api}/bus/`, { params: this.contexto.params() }),
      agencias: this.http.get<Agencia[]>(`${this.api}/agencia/`).pipe(catchError(() => of([] as Agencia[]))),
      tiposBus: this.http.get<TipoBus[]>(`${this.api}/tipobus/`, { params: this.contexto.params() }).pipe(catchError(() => of([] as TipoBus[]))),
      paquetes: this.http.get<PaqueteBasico[]>(`${this.api}/paquete/`, { params: this.contexto.params() }).pipe(catchError(() => of([] as PaqueteBasico[])))
    }).pipe(
      map((d) => ({
        buses: this.filtrarPorAgencia(d.buses || []),
        agencias: this.filtrarAgencias(d.agencias || []),
        tiposBus: d.tiposBus || [],
        paquetes: d.paquetes || []
      }))
    );
  }

  /** Catálogo de marcas (GET /marca/). */
  listarMarcas(): Observable<Marca[]> {
    return this.http.get<Marca[]>(`${this.api}/marca/`);
  }

  /** Lista de tipos de bus (se vuelve a pedir después de crear uno). */
  listarTiposBus(): Observable<TipoBus[]> {
    return this.http.get<TipoBus[]>(`${this.api}/tipobus/`, { params: this.contexto.params() });
  }

  // BACKEND-PENDIENTE: POST /tipobus/ no devuelve el id creado; se recarga la lista y se busca por nombre | endpoint o campo sugerido: "id" en la respuesta | módulo: Buses
  crearTipoBus(datos: TipoBusNuevo): Observable<unknown> {
    return this.http.post(`${this.api}/tipobus/`, datos);
  }

  eliminar(busId: number): Observable<unknown> {
    return this.http.delete(`${this.api}/bus/${busId}/`);
  }

  /** Cuántas sillas tiene el bus (las de su tipo de bus). */
  asientosDe(busId: number): Observable<AsientosBus> {
    return this.http.get<AsientosBus>(`${this.api}/bus/${busId}/asientos/`);
  }

  // El administrador (rol 2) solo ve los buses de su agencia; el backend sigue siendo quien valida.
  private filtrarPorAgencia(lista: Bus[]): Bus[] {
    const sesion = this.authService.getSesion();
    if (sesion.rolId !== 2) {
      return lista;
    }
    if (sesion.agenciaId == null) {
      return [];
    }
    return lista.filter((bus) => Number(bus.agencia_id) === sesion.agenciaId);
  }

  private filtrarAgencias(lista: Agencia[]): Agencia[] {
    const sesion = this.authService.getSesion();
    if (sesion.rolId !== 2 || sesion.agenciaId == null) {
      return lista;
    }
    return lista.filter((agencia) => agencia.id === sesion.agenciaId);
  }
}
